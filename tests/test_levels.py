import os
import random
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from bld.api import MAX_COUNT, WANT_KEYS, build_payload, piece_counts
from bld.cube import apply_alg, solved_state
from bld.solver import solve


def counts_of(scramble):
    return piece_counts(solve(apply_alg(solved_state(), scramble), parity_number=1))


def fits(counts, want):
    return all(n is None or counts[k] == n or (n == MAX_COUNT and counts[k] >= n) for k, n in want.items())


class Settings(unittest.TestCase):
    def test_each_setting_alone_is_honoured(self):
        for key in WANT_KEYS:
            for n in range(MAX_COUNT + 1):
                for seed in range(3):
                    want = {key: n}
                    payload = build_payload(None, seed, 1, want)
                    self.assertTrue(fits(counts_of(payload["scramble"]), want), (key, n, seed))
                    self.assertTrue(payload["verified"])

    def test_settings_combine_for_edges_and_corners_separately(self):
        want = {"edge_cycles": 0, "edge_flips": 1, "corner_cycles": 1, "corner_twists": 0}
        for seed in range(4):
            self.assertTrue(fits(counts_of(build_payload(None, seed, 1, want)["scramble"]), want))

    def test_all_zero_is_one_loop_each_and_nothing_flipped(self):
        want = {k: 0 for k in WANT_KEYS}
        counts = counts_of(build_payload(None, 3, 1, want)["scramble"])
        self.assertEqual(set(counts.values()), {0})

    def test_no_settings_is_a_plain_random_scramble_and_the_same_seed_repeats(self):
        self.assertEqual(build_payload(None, 9, 1)["scramble"], build_payload(None, 9, 1, {k: None for k in WANT_KEYS})["scramble"])
        want = {"edge_cycles": 2}
        self.assertEqual(build_payload(None, 9, 1, want)["scramble"], build_payload(None, 9, 1, want)["scramble"])

    def test_a_typed_scramble_ignores_the_settings(self):
        self.assertEqual(build_payload("R U R' U'", None, 1, {"edge_flips": 2})["scramble"], "R U R' U'")

    def test_bad_settings_are_refused(self):
        with self.assertRaisesRegex(ValueError, "between"):
            build_payload(None, 1, 1, {"edge_cycles": MAX_COUNT + 1})
        with self.assertRaisesRegex(ValueError, "unknown"):
            build_payload(None, 1, 1, {"nonsense": 1})

    def test_an_impossible_combination_gives_up_with_a_message(self):
        import bld.api as api
        old, api.MAX_TRIES = api.MAX_TRIES, 50
        try:
            with self.assertRaisesRegex(ValueError, "loosen"):
                build_payload(None, 1, 1, {k: MAX_COUNT for k in WANT_KEYS})
        finally:
            api.MAX_TRIES = old


if __name__ == "__main__":
    unittest.main()
