import { eventById, eventsOf } from './events';

describe('events', () => {
  it('offers every puzzle solved normally, one-handed and blindfolded', () => {
    expect(eventsOf('777').map((event) => event.id)).toEqual(['777', '777oh', '777bf']);
  });

  it('keeps the WCA average of an official event', () => {
    expect(eventById('444bf')).toMatchObject({
      official: true,
      average: 'mo3',
      scrambleEvent: '444bf',
    });
  });

  it('ranks an unofficial event like its puzzle, and scrambles it as its puzzle', () => {
    expect(eventById('666oh')).toMatchObject({
      official: false,
      average: 'mo3',
      scrambleEvent: '666',
    });
    expect(eventById('222oh')).toMatchObject({
      official: false,
      average: 'ao5',
      scrambleEvent: '222',
    });
    expect(eventById('pyrambf')).toMatchObject({
      official: false,
      average: 'mo3',
      scrambleEvent: 'pyram',
    });
  });
});
