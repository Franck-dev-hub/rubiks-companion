#!/usr/bin/env bash
#######################################
# Deploys the prod or preprod stack when the api image tagged :prod or :preprod
# changes on the registry: backs up the database, checks out its git tag, pulls
# the images, restarts the stack, probes /health and reports to Telegram. Run by
# launchd every 5 minutes, see docs/deployment/release-flow.md.
# Globals:
#   DEPLOY_TARGET   prod (default) or preprod: the watched tag, the compose project
#                   and every default path below.
#   RUBIKS_DIR      Checkout of this repository, defaults to ~/Server/<name>, where
#                   <name> is rubiks-companion or rubiks-companion-preprod.
#   RUBIKS_BACKUP_DIR
#                   Database dumps, the last 7 kept, defaults to
#                   ~/Server/backups/<name>.
#   TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
#                   Telegram bot and chat, read from DEPLOY_ENV_FILE when unset.
#                   No notification when empty.
#   DEPLOY_ENV_FILE Private env file, defaults to ~/.config/rubiks-companion-deploy/env.
#   DRY_RUN         1 prints the decision and changes nothing.
#   DEMO            1 sends a sample of each Telegram message and changes nothing.
#   XDG_STATE_HOME  Parent of the state folder <name>-deploy, defaults to ~/.local/state.
# Arguments:
#   None
# Outputs:
#   Nothing when the stack is up to date, one line per step during a deploy.
#   Errors on stderr.
# Returns:
#   0 when up to date, deployed or waiting for images, 1 on failure.
#######################################
set -euo pipefail

log() {
    echo "$(date '+%F %T') $*"
}

err() {
    echo "$(date '+%F %T') ERROR: $*" >&2
}

readonly DEPLOY_TARGET="${DEPLOY_TARGET:-prod}"
case "$DEPLOY_TARGET" in
    prod)
        readonly NAME=rubiks-companion
        readonly SECRETS_FILE=.env.prod.local
        readonly SECRET_KEYS="APP_SECRET POSTGRES_PASSWORD"
        COMPOSE_ARGS=(-f docker/compose.yaml -f docker/compose.prod.yaml
            --env-file .env --env-file .env.prod --env-file .env.prod.local)
        ;;
    preprod)
        readonly NAME=rubiks-companion-preprod
        readonly SECRETS_FILE=.env.preprod.local
        readonly SECRET_KEYS="APP_SECRET POSTGRES_PASSWORD PREPROD_AUTH_USER PREPROD_AUTH_HASH"
        # Its own project name, so its volumes, and thus its database, are not the prod ones.
        COMPOSE_ARGS=(-p rubiks-preprod
            -f docker/compose.yaml -f docker/compose.prod.yaml -f docker/compose.preprod.yaml
            --env-file .env --env-file .env.prod --env-file .env.preprod --env-file .env.preprod.local)
        ;;
    *)
        err "DEPLOY_TARGET must be prod or preprod, not ${DEPLOY_TARGET}"
        exit 1
        ;;
esac
readonly WATCHED_TAG=$DEPLOY_TARGET
readonly RUBIKS_DIR="${RUBIKS_DIR:-$HOME/Server/$NAME}"
readonly RUBIKS_BACKUP_DIR="${RUBIKS_BACKUP_DIR:-$HOME/Server/backups/$NAME}"
readonly DEPLOY_ENV_FILE="${DEPLOY_ENV_FILE:-$HOME/.config/rubiks-companion-deploy/env}"
readonly DRY_RUN="${DRY_RUN:-0}"
readonly STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/$NAME-deploy"
readonly SERVICES="api frontend"
readonly HEALTH_TRIES=30
readonly HEALTH_DELAY=10
readonly BACKUP_KEEP=7
readonly FINAL_TAG='^v[0-9]+\.[0-9]+\.[0-9]+$'
readonly RC_TAG='^v[0-9]+\.[0-9]+\.[0-9]+-rc\.[0-9]+$'
readonly MANIFEST_TYPES="application/vnd.oci.image.index.v1+json,application/vnd.oci.image.manifest.v1+json,application/vnd.docker.distribution.manifest.list.v2+json,application/vnd.docker.distribution.manifest.v2+json"

# Reads one value without sourcing: an env file is not a shell script.
env_value() {
    sed -n -E "s/^$2=[\"']?([^\"']*)[\"']?$/\1/p" "$1" | tail -n 1
}

# Last non-empty value across the --env-file entries of COMPOSE_ARGS, in their order.
layered_value() {
    local i found value=""

    for ((i = 0; i < ${#COMPOSE_ARGS[@]} - 1; i++)); do
        [[ "${COMPOSE_ARGS[i]}" == --env-file && -f "${COMPOSE_ARGS[i + 1]}" ]] || continue
        found=$(env_value "${COMPOSE_ARGS[i + 1]}" "$1")
        [[ -z "$found" ]] || value=$found
    done
    echo "$value"
}

# Who can reach the stack, and where, for the deploy message.
access_word() {
    case "$(layered_value PROJECT_ACCESS)" in
        public) echo public ;;
        private) echo privé ;;
    esac
}

live_message() {
    printf '🟢 <b>%s - DEPLOY</b> %s\nrubiks-companion\n<code>%s en ligne</code>\n%s' \
        "$(tr '[:lower:]' '[:upper:]' <<< "$DEPLOY_TARGET")" "$(access_word)" "$1" "$(layered_value DEFAULT_URI)"
}

failed_message() {
    printf '🔴 <b>%s - DEPLOY</b> %s\nrubiks-companion\n<code>%s en échec</code>\n~/Library/Logs/%s-deploy.log' \
        "$(tr '[:lower:]' '[:upper:]' <<< "$DEPLOY_TARGET")" "$(access_word)" "$1" "$NAME"
}

# Returns 1 when the tag does not exist, 2 when the registry fails.
registry_digest() {
    local repository="${REGISTRY_NAMESPACE}/$1" tag=$2 token headers status

    token=$(curl -fsS --max-time 20 \
        "https://${REGISTRY_HOST}/token?scope=repository:${repository}:pull" | jq -r .token) || return 2
    headers=$(curl -sSI --max-time 20 -H "Authorization: Bearer ${token}" -H "Accept: ${MANIFEST_TYPES}" \
        "https://${REGISTRY_HOST}/v2/${repository}/manifests/${tag}" | tr -d '\r') || return 2
    status=$(echo "$headers" | awk 'NR == 1 { print $2 }')

    case "$status" in
        200) echo "$headers" | awk -F': ' 'tolower($1) == "docker-content-digest" { print $2 }' ;;
        404) return 1 ;;
        *) return 2 ;;
    esac
}

# The token goes through stdin: on the command line, ps would show it to every user.
notify() {
    [[ -n "$TELEGRAM_BOT_TOKEN" && -n "$TELEGRAM_CHAT_ID" ]] || return 0
    printf 'url = "https://api.telegram.org/bot%s/sendMessage"\n' "$TELEGRAM_BOT_TOKEN" \
        | curl -fsS --max-time 20 -o /dev/null -K - \
            --data-urlencode "chat_id=${TELEGRAM_CHAT_ID}" --data-urlencode "text=$1" \
            --data-urlencode parse_mode=HTML --data-urlencode 'link_preview_options={"is_disabled":true}' \
        || err "Telegram notification failed"
}

# A killed run leaves its lock behind: take it over once its process is gone.
lock() {
    local pid

    mkdir -p "$STATE_DIR"
    if ! mkdir "$STATE_DIR/lock" 2>/dev/null; then
        pid=$(cat "$STATE_DIR/lock/pid" 2>/dev/null || true)
        if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
            exit 0
        fi
        log "Taking over the stale lock of process ${pid:-unknown}"
    fi
    echo $$ > "$STATE_DIR/lock/pid"
    trap 'rm -rf "$STATE_DIR/lock"' EXIT
}

# A missing or placeholder secret would run the stack on a value published in the repository.
check_secrets() {
    local key value

    if [[ ! -f "$SECRETS_FILE" ]]; then
        err "${SECRETS_FILE} is missing in ${RUBIKS_DIR}"
        return 1
    fi
    for key in $SECRET_KEYS; do
        value=$(env_value "$SECRETS_FILE" "$key")
        if [[ -z "$value" || "$value" == change-me ]]; then
            err "${key} is missing, empty or still a placeholder in ${SECRETS_FILE}"
            return 1
        fi
    done
}

compose() {
    docker compose "${COMPOSE_ARGS[@]}" "$@"
}

# Prints the highest tag on the commit that matches the pattern, fails when there is none.
tag_at() {
    local tag

    tag=$(git tag --points-at "$1" --sort=-v:refname --list 'v*' | grep -E "$2" | head -n 1) || true
    [[ -n "$tag" ]] && echo "$tag"
}

# Migrations run on start: rolling back a schema change needs the data from before it.
backup() {
    local running ref file old

    running=$(compose ps -q --status running database) || return 1
    if [[ -z "$running" ]]; then
        log "No running database, no backup"
        return 0
    fi

    mkdir -p "$RUBIKS_BACKUP_DIR" && chmod 700 "$RUBIKS_BACKUP_DIR" || return 1
    ref=$(tag_at HEAD "$FINAL_TAG" || tag_at HEAD "$RC_TAG" || git rev-parse --short HEAD) || return 1
    file="${RUBIKS_BACKUP_DIR}/$(date '+%Y%m%d-%H%M%S')-${ref}.dump"
    log "Backing up the database to ${file}"
    # Escaped dollars: the container expands its own variables, so no secret reaches the command line.
    if ! (umask 077 && compose exec -T database sh -c "pg_dump -Fc -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\"" > "$file"); then
        rm -f "$file"
        err "database backup failed"
        return 1
    fi

    find "$RUBIKS_BACKUP_DIR" -maxdepth 1 -type f -name '*.dump' | sort -r | tail -n "+$((BACKUP_KEEP + 1))" \
        | while IFS= read -r old; do rm -f "$old"; done
}

wait_for_health() {
    local try

    for ((try = 1; try <= HEALTH_TRIES; try++)); do
        if compose exec -T api curl -fsS --max-time 5 http://localhost:8000/health > /dev/null 2>&1; then
            return 0
        fi
        sleep "$HEALTH_DELAY"
    done
    return 1
}

# Runs behind ||, where set -e is off: each step returns 1 itself, 3 means release incomplete.
deploy() {
    local digest=$1 image labels revision version service

    image="${REGISTRY_HOST}/${REGISTRY_NAMESPACE}/api"
    docker pull -q "${image}@${digest}" > /dev/null || return 1
    labels=$(docker image inspect "${image}@${digest}" --format \
        '{{index .Config.Labels "org.opencontainers.image.revision"}} {{index .Config.Labels "org.opencontainers.image.version"}}') \
        || return 1
    read -r revision version <<< "$labels" || true
    if [[ -z "$revision" ]]; then
        err "${image}@${digest} has no revision label"
        return 1
    fi

    # The images are pushed one by one: wait until the whole release is there.
    for service in $SERVICES; do
        registry_digest "$service" "sha-${revision}" > /dev/null || return 3
    done
    log "New api:${WATCHED_TAG} digest ${digest}"

    # Before any change, so a missing secret leaves the repository and the stack as they are.
    check_secrets || return 1

    # Pinned to the revision, so a push during the deploy cannot mix two releases.
    export PROJECT_IMAGE_TAG="sha-${revision}"
    backup || return 1

    git fetch -q --tags --force origin || return 1
    # The image label holds the rc: a final tag on the same commit names the prod release.
    if ! DEPLOYED_REF=$(tag_at "$revision" "$FINAL_TAG"); then
        if [[ "$version" == v* ]] && git rev-parse -q --verify "refs/tags/${version}" > /dev/null; then
            DEPLOYED_REF=$version
        else
            DEPLOYED_REF=$revision
        fi
    fi
    log "Checking out ${DEPLOYED_REF}"
    git checkout -q "$DEPLOYED_REF" || return 1

    # Shown in the app: the same image runs under an rc tag, then under the final one.
    export APP_VERSION="$DEPLOYED_REF"
    log "Pulling ${PROJECT_IMAGE_TAG}"
    compose pull -q || return 1
    log "Starting the stack"
    compose up -d --remove-orphans || return 1

    log "Waiting for /health"
    if ! wait_for_health; then
        err "/health did not answer after $((HEALTH_TRIES * HEALTH_DELAY)) seconds"
        return 1
    fi

    docker image prune -f > /dev/null || true
}

main() {
    local digest deployed failed status

    cd "$RUBIKS_DIR"
    lock

    REGISTRY_HOST=$(env_value .env DOCKER_REGISTRY)
    REGISTRY_NAMESPACE=${REGISTRY_HOST#*/}
    REGISTRY_HOST=${REGISTRY_HOST%%/*}
    TELEGRAM_BOT_TOKEN="${TELEGRAM_BOT_TOKEN:-}"
    TELEGRAM_CHAT_ID="${TELEGRAM_CHAT_ID:-}"
    if [[ -f "$DEPLOY_ENV_FILE" ]]; then
        [[ -n "$TELEGRAM_BOT_TOKEN" ]] || TELEGRAM_BOT_TOKEN=$(env_value "$DEPLOY_ENV_FILE" TELEGRAM_BOT_TOKEN)
        [[ -n "$TELEGRAM_CHAT_ID" ]] || TELEGRAM_CHAT_ID=$(env_value "$DEPLOY_ENV_FILE" TELEGRAM_CHAT_ID)
    fi
    DEPLOYED_REF=""

    if [[ "${DEMO:-0}" == 1 ]]; then
        notify "$(live_message "DÉMO $(git describe --tags 2>/dev/null || echo vX.Y.Z)")"
        notify "$(failed_message "DÉMO vX.Y.Z")"
        return 0
    fi

    status=0
    digest=$(registry_digest api "$WATCHED_TAG") || status=$?
    if ((status != 0)); then
        # Logged once per outage, so a long one does not fill the log.
        if [[ ! -f "$STATE_DIR/registry-error" ]]; then
            err "cannot read api:${WATCHED_TAG} from ${REGISTRY_HOST} (code ${status})"
            touch "$STATE_DIR/registry-error"
        fi
        return 1
    fi
    rm -f "$STATE_DIR/registry-error"

    deployed=$(cat "$STATE_DIR/deployed" 2>/dev/null || true)
    failed=$(cat "$STATE_DIR/failed" 2>/dev/null || true)

    if [[ "$DRY_RUN" == 1 ]]; then
        echo "remote:   api:${WATCHED_TAG} ${digest}"
        echo "deployed: ${deployed:-none}"
        echo "failed:   ${failed:-none}"
        if [[ "$digest" == "$deployed" || "$digest" == "$failed" ]]; then
            echo "decision: nothing to do"
        else
            echo "decision: deploy"
        fi
        return 0
    fi

    # A failed release is retried only once a new one replaces it.
    [[ "$digest" != "$deployed" && "$digest" != "$failed" ]] || return 0

    status=0
    deploy "$digest" || status=$?

    case "$status" in
        0)
            echo "$digest" > "$STATE_DIR/deployed"
            rm -f "$STATE_DIR/failed"
            log "Deployed ${DEPLOYED_REF}"
            notify "$(live_message "$DEPLOYED_REF")"
            ;;
        3)
            if [[ "$(cat "$STATE_DIR/waiting" 2>/dev/null || true)" != "$digest" ]]; then
                log "Waiting for every image of ${digest}"
                echo "$digest" > "$STATE_DIR/waiting"
            fi
            ;;
        *)
            echo "$digest" > "$STATE_DIR/failed"
            # The stack no longer runs the last good digest: promoting it again must redeploy.
            rm -f "$STATE_DIR/deployed"
            err "deploy of ${digest} failed"
            notify "$(failed_message "${DEPLOYED_REF:-$digest}")"
            return 1
            ;;
    esac
}

# Kept on one line: the git checkout replaces this file while it runs.
main "$@"; exit
