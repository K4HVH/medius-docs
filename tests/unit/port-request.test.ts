import { describe, it, expect, vi, afterEach } from 'vitest';
import { requestMediusPort, requestRomPort } from '../../src/dashboard/serial';

const requestPort = vi.fn(async (_options?: unknown) => ({}) as SerialPort);

const withSerial = () => vi.stubGlobal('navigator', { serial: { requestPort } });

afterEach(() => {
  requestPort.mockClear();
  vi.unstubAllGlobals();
});

describe('the port chooser', () => {
  it('the control port is filtered to the CH343 by default', async () => {
    withSerial();
    await requestMediusPort();
    expect(requestPort.mock.calls).toEqual([[{ filters: [{ usbVendorId: 0x1a86, usbProductId: 0x55d3 }] }]]);
  });

  it('a chip in ROM download is filtered to Espressif by default', async () => {
    withSerial();
    await requestRomPort();
    expect(requestPort.mock.calls).toEqual([[{ filters: [{ usbVendorId: 0x303a }] }]]);
  });

  it('all ports asks with no options at all', async () => {
    withSerial();
    await requestMediusPort(true);
    await requestRomPort(true);
    expect(requestPort.mock.calls).toEqual([[], []]);
  });
});
