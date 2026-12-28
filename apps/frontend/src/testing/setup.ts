// Test files share one jsdom, which has no Web Animations: a fake left by one would break the next.
Reflect.deleteProperty(HTMLElement.prototype, 'animate');
