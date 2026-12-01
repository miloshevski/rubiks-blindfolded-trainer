import os
import random
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from bld.api import MAX_COUNT, WANT_KEYS, _check_want, _fits, build_payload, piece_counts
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


    def test_exact_three_does_not_accept_four_but_legacy_three_does(self):
        counts = dict.fromkeys(WANT_KEYS, 0)
        for key in ('edge_flips', 'corner_twists'):
            counts[key] = 4
            self.assertFalse(_fits(counts, {key: 'exact:3'}))
            self.assertTrue(_fits(counts, {key: 3}))
            self.assertTrue(_fits(counts, {key: 'exact:4'}))
            counts[key] = 0

    def test_at_least_one_excludes_zero_without_requiring_a_specific_number(self):
        for key in ('edge_flips', 'corner_twists'):
            for count in range(5):
                counts = dict.fromkeys(WANT_KEYS, 0)
                counts[key] = count
                self.assertEqual(_fits(counts, {key: 'min:1'}), count >= 1)

    def test_new_orientation_filters_generate_matching_scrambles(self):
        for key in ('edge_flips', 'corner_twists'):
            for wanted in ('min:1', 'exact:3'):
                payload = build_payload(None, 1, 1, {key: wanted})
                count = counts_of(payload['scramble'])[key]
                if wanted == 'exact:3':
                    self.assertEqual(count, 3)
                else:
                    self.assertGreaterEqual(count, 1)
                self.assertTrue(payload['verified'])

    def test_orientation_bounds_and_malformed_filters_are_validated(self):
        _check_want({'edge_flips': 'exact:11', 'corner_twists': 'exact:7'})
        for key, bad in (('edge_flips', 'exact:12'), ('corner_twists', 'exact:8'),
                         ('edge_flips', 'exact:-1'), ('edge_flips', 'exact:3.5'),
                         ('edge_flips', 'exact:03'), ('edge_flips', 'min:nan'),
                         ('edge_flips', True), ('edge_flips', 'any'), ('edge_cycles', 'exact:3')):
            with self.subTest(key=key, value=bad), self.assertRaises(ValueError):
                _check_want({key: bad})

    def test_new_filters_combine_independently_and_respect_search_budget(self):
        from unittest.mock import patch
        import bld.api as api
        want = {'edge_flips': 'min:1', 'corner_twists': 0}
        payload = build_payload(None, 1, 1, want)
        count = counts_of(payload['scramble'])
        self.assertGreaterEqual(count['edge_flips'], 1)
        self.assertEqual(count['corner_twists'], 0)
        with patch.object(api, 'MAX_TRIES', 1):
            with self.assertRaisesRegex(ValueError, 'loosen'):
                build_payload(None, 1, 1, {'edge_flips': 'exact:11', 'corner_twists': 'exact:7'})


    def test_api_parses_explicit_orientation_counts(self):
        import bld.api as api
        query = {'seed': '1', 'edge_flips': 'exact:3', 'corner_twists': '0'}
        result = api.API['/api/cube'](lambda key, default='': query.get(key, default))
        self.assertEqual(piece_counts(solve(apply_alg(solved_state(), result['scramble'])))['edge_flips'], 3)
        self.assertEqual(piece_counts(solve(apply_alg(solved_state(), result['scramble'])))['corner_twists'], 0)
        # Memo training uses the same level parser.
        query = {'seed': '1', 'edge_flips': 'min:1'}
        result = api.API['/api/memo-cube'](lambda key, default='': query.get(key, default))
        self.assertGreaterEqual(piece_counts(solve(apply_alg(solved_state(), result['scramble'])))['edge_flips'], 1)


if __name__ == "__main__":
    unittest.main()
