"""Check recalled tracing independently for edges and corners, accepting alternate cycles."""
from itertools import zip_longest

from .constants import DEFAULT_PARITY, LETTERS
from .cube import EDGE, apply_algs, centers_solved, is_solved, slot_index
from .practice import normalize, user_steps
from .solver import edge_execution_letters, pair_up, solve


def check_memo(state, edges, corners, parity=DEFAULT_PARITY):
    """Input is raw memo, before M2 even-position substitutions.

    Compare the entered edge execution with the reference state after edges/parity.
    Check corners from that reference state so an edge mistake cannot spoil the
    corner grade. Comparing cube states accepts alternative cycle-break choices.
    """
    edges, corners = normalize(edges), normalize(corners)
    reference = solve(state, parity_number=parity)
    reference_edges = [(label, alg) for label, alg in reference.labelled_steps() if not label.startswith('Corners ')]
    edge_start = apply_algs(state, (alg for _, alg in reference_edges))
    execution = ''.join(edge_execution_letters(edges))
    entered_steps = user_steps(execution, '', parity if len(edges) % 2 else None)
    entered_state = apply_algs(state, (alg for _, alg in entered_steps))
    edges_ok = centers_solved(entered_state) and all(entered_state[i] == edge_start[i] for i in (slot_index(EDGE, letter) for letter in LETTERS))
    corner_steps = user_steps('', corners)
    corners_ok = is_solved(apply_algs(edge_start, (alg for _, alg in corner_steps)))

    def report(entered, expected, valid, executed):
        expected = ''.join(expected)
        first = next((i + 1 for i, (a, b) in enumerate(zip_longest(entered, expected)) if a != b), None)
        return {'correct': valid, 'exact': entered == expected, 'entered': pair_up(entered),
                'reference': pair_up(expected), 'execution': pair_up(executed),
                'first_difference': first if not valid else None}

    expected_execution = ''.join(edge_execution_letters(reference.edge_memo))
    return {
        'correct': edges_ok and corners_ok,
        'edges': report(edges, reference.edge_memo, edges_ok, execution),
        'corners': report(corners, reference.corner_memo, corners_ok, corners),
        'parity_required': bool(len(edges) % 2),
        'execution_letters_entered': not edges_ok and edges == expected_execution and edges != ''.join(reference.edge_memo),
    }
