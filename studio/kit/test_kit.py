"""Run: python3 -m unittest kit.test_kit   (from studio/)  or  python3 studio/kit/test_kit.py"""
import json, math, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from kit import Timeline, Library, frame, set_camera, two_shot, over_shoulder

PUB = Path(__file__).resolve().parent.parent / 'public'
WORDS = [{'w': w, 's': i * .5, 'e': i * .5 + .4} for i, w in enumerate(['In', 'this', 'world,', 'Everyone', 'laughed.', 'Everyone', 'left'])]

class T(unittest.TestCase):
    def tl(self):
        f = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump({'words': WORDS, 'duration': 4}, f); f.close()
        return Timeline(f.name)
    def test_at_cursor_and_lead(self):
        t = self.tl()
        self.assertAlmostEqual(t.at('this world'), .5 - .08)
        self.assertAlmostEqual(t.at('everyone'), 1.5 - .08)
        self.assertAlmostEqual(t.at('everyone', lead=0), 2.5)   # cursor moved past the first one
        t.reset(); self.assertAlmostEqual(t.at('everyone', lead=0), 1.5)
        with self.assertRaises(LookupError): t.at('nothing here')
    def test_prefix(self):
        t = self.tl()
        with self.assertRaises(LookupError): t.at('laugh')
        self.assertAlmostEqual(t.at('laugh', lead=0, prefix=True), 2.0)  # 'laughed' is word 4
    def test_end_of(self):
        t = self.tl(); t.at('this')
        self.assertAlmostEqual(t.end_of('everyone laughed'), 4 * .5 + .4)
        self.assertEqual(t.cursor, 2)   # unchanged

class C(unittest.TestCase):
    def test_frame_geometry(self):
        f = frame('close', [10, 0, 5], toward=[10, 0, 20], subject_h=2.0)
        self.assertAlmostEqual(math.dist([f['cam'][0], f['cam'][2]], [10, 5]), 1.0 * 2.0, 3)
        self.assertGreater(f['cam'][2], 5)                      # on the toward side
        self.assertAlmostEqual(f['target'][1], 2.0 * .86, 3)    # head-ish
        self.assertEqual(f['target'][0], 10)
        self.assertEqual(frame('close', [0, 0, 0], subject_h=2.0, focal=50)['focal'], 50)
    def test_two_and_ots(self):
        t = two_shot([-1, 0, 0], [1, 0, 0]); self.assertAlmostEqual(t['target'][0], 0); self.assertGreater(t['cam'][2], 0)
        o = over_shoulder([0, 0, 5], [0, 0, 0]); self.assertGreater(o['cam'][2], 5); self.assertAlmostEqual(o['target'][0], 0)
    def test_set_camera_bedroom(self):
        lib = Library(PUB)
        c = set_camera(lib, 'bedroom', 'Bedroom Bed close', offset_x=600)
        self.assertEqual(c['cam'], [600 - 1.15, 1.5, -.4]); self.assertEqual(c['focal'], 26)
        self.assertEqual(set_camera(lib, 'bedroom', 'bed close')['cam'], [-1.15, 1.5, -.4])   # unique substring
        with self.assertRaises(KeyError): set_camera(lib, 'bedroom', 'nonexistent')

class L(unittest.TestCase):
    def test_height_and_spots(self):
        lib = Library(PUB)
        self.assertEqual(lib.height('liam'), 2.0); self.assertEqual(lib.height('jessica'), 1.95); self.assertEqual(lib.height('bruno'), 2.7)
        self.assertEqual(lib.height('unknown-kid'), 2.0)
        self.assertEqual(lib.spots('bedroom')['bed_sit'], [-2.05, .62, -1.6])
        for cid in lib.cast: self.assertIn(cid, lib._chars)   # every cast id has an entry

if __name__ == '__main__': unittest.main()
