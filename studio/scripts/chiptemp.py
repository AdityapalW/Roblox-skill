# Read-only chip temperature gate (Apple Silicon, IOKit HID). Copy of episodes/05-soulmate-hand/production/chiptemp.py logic.
#   python3 scripts/chiptemp.py [--max 80] [--wait]     exit 0 below limit, 2 at/above, 3 cannot read
# Importable: read_max_c() -> (max_c, sensor_count) or None.
import argparse, sys, time
import ctypes, ctypes.util
from ctypes import c_void_p, c_int, c_int64, c_double, c_uint32
iokit = ctypes.CDLL(ctypes.util.find_library('IOKit')); cf = ctypes.CDLL(ctypes.util.find_library('CoreFoundation'))
cf.CFStringCreateWithCString.restype = c_void_p; cf.CFStringCreateWithCString.argtypes = [c_void_p, ctypes.c_char_p, c_uint32]
cf.CFNumberCreate.restype = c_void_p; cf.CFNumberCreate.argtypes = [c_void_p, c_int, c_void_p]
cf.CFDictionaryCreate.restype = c_void_p; cf.CFDictionaryCreate.argtypes = [c_void_p, c_void_p, c_void_p, c_int64, c_void_p, c_void_p]
cf.CFArrayGetCount.restype = c_int64; cf.CFArrayGetCount.argtypes = [c_void_p]
cf.CFArrayGetValueAtIndex.restype = c_void_p; cf.CFArrayGetValueAtIndex.argtypes = [c_void_p, c_int64]
cf.CFStringGetCString.argtypes = [c_void_p, ctypes.c_char_p, c_int64, c_uint32]
iokit.IOHIDEventSystemClientCreate.restype = c_void_p; iokit.IOHIDEventSystemClientCreate.argtypes = [c_void_p]
iokit.IOHIDEventSystemClientSetMatching.argtypes = [c_void_p, c_void_p]
iokit.IOHIDEventSystemClientCopyServices.restype = c_void_p; iokit.IOHIDEventSystemClientCopyServices.argtypes = [c_void_p]
iokit.IOHIDServiceClientCopyProperty.restype = c_void_p; iokit.IOHIDServiceClientCopyProperty.argtypes = [c_void_p, c_void_p]
iokit.IOHIDServiceClientCopyEvent.restype = c_void_p; iokit.IOHIDServiceClientCopyEvent.argtypes = [c_void_p, c_int64, c_int, c_int64]
iokit.IOHIDEventGetFloatValue.restype = c_double; iokit.IOHIDEventGetFloatValue.argtypes = [c_void_p, c_int]
s = lambda x: cf.CFStringCreateWithCString(None, x.encode(), 0x08000100)
n = lambda v: cf.CFNumberCreate(None, 3, ctypes.byref(c_int(v)))
k = (c_void_p * 2)(s('PrimaryUsagePage'), s('PrimaryUsage')); v = (c_void_p * 2)(n(0xff00), n(5))
d = cf.CFDictionaryCreate(None, k, v, 2, ctypes.c_void_p.in_dll(cf, 'kCFTypeDictionaryKeyCallBacks') and ctypes.addressof(ctypes.c_void_p.in_dll(cf, 'kCFTypeDictionaryKeyCallBacks')), ctypes.addressof(ctypes.c_void_p.in_dll(cf, 'kCFTypeDictionaryValueCallBacks')))
c = iokit.IOHIDEventSystemClientCreate(None); iokit.IOHIDEventSystemClientSetMatching(c, d)

def read_max_c():
    """Highest die temperature in C (PMU tdie*, else any sensor), or None if unreadable."""
    try:
        svcs = iokit.IOHIDEventSystemClientCopyServices(c); out = []
        for i in range(cf.CFArrayGetCount(svcs) if svcs else 0):
            sv = cf.CFArrayGetValueAtIndex(svcs, i); name = iokit.IOHIDServiceClientCopyProperty(sv, s('Product'))
            buf = ctypes.create_string_buffer(128)
            if not name or not cf.CFStringGetCString(name, buf, 128, 0x08000100): continue
            ev = iokit.IOHIDServiceClientCopyEvent(sv, 15, 0, 0)
            if ev: out.append((buf.value.decode(), iokit.IOHIDEventGetFloatValue(ev, 15 << 16)))
    except Exception:
        return None
    die = [t for nm, t in out if 'tdie' in nm.lower()] or [t for _, t in out]
    return (max(die), len(die)) if die else None

def main():
    ap = argparse.ArgumentParser(description='Chip temperature gate. Exit 0 below --max, 2 at/above, 3 unreadable.')
    ap.add_argument('--max', type=float, default=80.0, help='limit in C (default 80)')
    ap.add_argument('--wait', action='store_true', help='re-check every 120 s until below the limit')
    a = ap.parse_args()
    while True:
        r = read_max_c()
        if r is None:
            print('chiptemp: cannot read sensors'); return 3
        t, n = r
        print(f'max tdie {t:.1f} C over {n} sensors (limit {a.max:g})', flush=True)
        if t < a.max: return 0
        if not a.wait: return 2
        print('chiptemp: too hot, re-checking in 120 s', flush=True); time.sleep(120)

if __name__ == '__main__':
    sys.exit(main())
