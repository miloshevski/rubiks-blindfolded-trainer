import os
import random
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from bld.api import MAX_LEVEL, build_payload, cycle_breaks
from bld.cube import apply_alg, solved_state
from bld.solver import solve


def breaks_of(scramble):
    return cycle_breaks(solve(apply_alg(solved_state(), scramble), parity_number=1))


class Levels(unittest.TestCase):
    def test_every_level_gives_a_scramble_with_that_many_cycles(self):
        for level in range(MAX_LEVEL + 1):
            for seed in range(5):
                payload = build_payload(None, seed, 1, level)
                breaks = breaks_of(payload["scramble"])
                self.assertTrue(breaks == level or (level == MAX_LEVEL and breaks > level), (level, seed, breaks))
                self.assertTrue(payload["verified"])

    def test_level_zero_has_no_extra_cycles_and_no_flips(self):
        solution = solve(apply_alg(solved_state(), build_payload(None, 3, 1, 0)["scramble"]), parity_number=1)
        for _, kind in solution.edge_groups + solution.corner_groups:
            self.assertEqual(kind, "buffer")

    def test_no_level_is_a_plain_random_scramble_and_the_same_seed_repeats(self):
        self.assertEqual(build_payload(None, 9, 1)["scramble"], build_payload(None, 9, 1, None)["scramble"])
        self.assertEqual(build_payload(None, 9, 1, 2)["scramble"], build_payload(None, 9, 1, 2)["scramble"])

    def test_a_typed_scramble_ignores_the_level(self):
        self.assertEqual(build_payload("R U R' U'", None, 1, 3)["scramble"], "R U R' U'")

    def test_bad_levels_are_refused(self):
        for bad in (-1, MAX_LEVEL + 1):
            with self.assertRaisesRegex(ValueError, "level"):
                build_payload(None, 1, 1, bad)


if __name__ == "__main__":
    unittest.main()
