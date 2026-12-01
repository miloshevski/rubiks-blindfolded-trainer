import random
import unittest
from unittest.mock import patch

from bld import api
from bld.cube import random_scramble, solved_state
from bld.memo import check_memo
from bld.paint import scramble_state
from bld.solver import edge_execution_letters, solve


class MemoTraining(unittest.TestCase):
    def test_reference_memos_solve_for_both_parity_algorithms(self):
        for parity in (1, 2):
            for seed in range(20):
                state = scramble_state(random_scramble(rng=random.Random(seed)))
                solution = solve(state, parity_number=parity)
                result = check_memo(state, ' '.join(solution.edge_memo).lower(), ' '.join(solution.corner_memo), parity)
                self.assertTrue(result['correct'], (seed, parity))
                self.assertTrue(result['edges']['exact'])
                self.assertTrue(result['corners']['exact'])
                self.assertEqual(result['edges']['execution'].replace(' ', ''), ''.join(edge_execution_letters(solution.edge_memo)))

    def test_alternative_cycle_order_is_accepted(self):
        state = scramble_state(random_scramble(rng=random.Random(0)))
        solution = solve(state)
        self.assertEqual(''.join(solution.edge_memo), 'LQBROCIDPGTWE')
        result = check_memo(state, 'LQBRODPGTWECI', ''.join(solution.corner_memo))
        self.assertTrue(result['correct'])
        self.assertFalse(result['edges']['exact'])
        self.assertIsNone(result['edges']['first_difference'])

    def test_bad_edges_do_not_spoil_correct_corner_grade(self):
        state = scramble_state('R U F')
        solution = solve(state)
        result = check_memo(state, '', ''.join(solution.corner_memo))
        self.assertFalse(result['correct'])
        self.assertFalse(result['edges']['correct'])
        self.assertTrue(result['corners']['correct'])
        self.assertEqual(result['edges']['first_difference'], 1)

    def test_bad_corners_do_not_spoil_correct_edge_grade(self):
        state = scramble_state('R U F')
        solution = solve(state)
        result = check_memo(state, ''.join(solution.edge_memo), '')
        self.assertTrue(result['edges']['correct'])
        self.assertFalse(result['corners']['correct'])

    def test_execution_letters_are_distinguished_from_traced_memo(self):
        state = scramble_state(random_scramble(rng=random.Random(0)))
        solution = solve(state)
        result = check_memo(state, ''.join(edge_execution_letters(solution.edge_memo)), ''.join(solution.corner_memo))
        self.assertTrue(result['execution_letters_entered'])
        self.assertFalse(result['edges']['correct'])
        self.assertTrue(result['corners']['correct'])

    def test_empty_memos_are_valid_for_a_solved_cube(self):
        result = check_memo(solved_state(), '', '')
        self.assertTrue(result['correct'])
        self.assertFalse(result['parity_required'])

    def test_input_errors_retain_existing_security_limits(self):
        for edges, corners in (('Y', ''), ('K', ''), ('', 'A'), ('B' * 65, ''), ('', 'B' * 65)):
            with self.assertRaises(ValueError):
                check_memo(solved_state(), edges, corners)
        for query in ({'edges': 'B' * 65, 'scramble': 'R'}, {'scramble': ''}, {'scramble': 'R', 'parity_alg': '3'}):
            with self.assertRaises(ValueError):
                api._api_memo_check(lambda key, default='': query.get(key, default))

    def test_inspection_never_returns_answers_or_animation_frames(self):
        query = {'seed': '1'}
        with patch.object(api, 'frames_for', side_effect=AssertionError('not needed')):
            payload = api._api_memo_cube(lambda key, default='': query.get(key, default))
        self.assertEqual(set(payload), {'scramble', 'facelets', 'letters', 'absolute_letters'})
        self.assertIsNone(payload['letters'])
        self.assertEqual(set(payload['facelets']), set('URFDLB'))

    def test_no_animation_frames_are_built_when_checking_memo(self):
        with patch.object(api, 'frames_for', side_effect=AssertionError('not needed')):
            query = {'scramble': 'R', 'edges': '', 'corners': ''}
            result = api._api_memo_check(lambda key, default='': query.get(key, default))
            self.assertFalse(result['correct'])


if __name__ == '__main__':
    unittest.main()
