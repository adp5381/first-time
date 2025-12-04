#!/usr/bin/env python3
"""
Dice Roll Simulator
A simple command-line dice rolling simulator supporting various dice types.
"""

import random
import argparse


def roll_dice(sides=6, count=1):
    """
    Roll one or more dice with a specified number of sides.

    Args:
        sides (int): Number of sides on the dice (default: 6)
        count (int): Number of dice to roll (default: 1)

    Returns:
        dict: Contains 'rolls' (list of individual results), 'total' (sum), and 'sides'
    """
    if sides < 2:
        raise ValueError("Dice must have at least 2 sides")
    if count < 1:
        raise ValueError("Must roll at least 1 die")

    rolls = [random.randint(1, sides) for _ in range(count)]
    return {
        'rolls': rolls,
        'total': sum(rolls),
        'sides': sides,
        'count': count
    }


def display_result(result):
    """
    Display the dice roll result in a formatted way.

    Args:
        result (dict): Result dictionary from roll_dice()
    """
    dice_name = f"d{result['sides']}"

    if result['count'] == 1:
        print(f"\n🎲 Rolling 1{dice_name}: {result['rolls'][0]}")
    else:
        print(f"\n🎲 Rolling {result['count']}{dice_name}:")
        print(f"   Individual rolls: {result['rolls']}")
        print(f"   Total: {result['total']}")


def main():
    """Main function to handle command-line interface."""
    parser = argparse.ArgumentParser(
        description='Dice Roll Simulator - Roll various types of dice',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s              Roll a single 6-sided die (1d6)
  %(prog)s -s 20        Roll a single 20-sided die (1d20)
  %(prog)s -c 3         Roll three 6-sided dice (3d6)
  %(prog)s -c 4 -s 8    Roll four 8-sided dice (4d8)
        """
    )

    parser.add_argument(
        '-s', '--sides',
        type=int,
        default=6,
        help='Number of sides on the dice (default: 6)'
    )

    parser.add_argument(
        '-c', '--count',
        type=int,
        default=1,
        help='Number of dice to roll (default: 1)'
    )

    parser.add_argument(
        '--interactive',
        action='store_true',
        help='Run in interactive mode'
    )

    args = parser.parse_args()

    if args.interactive:
        interactive_mode()
    else:
        try:
            result = roll_dice(sides=args.sides, count=args.count)
            display_result(result)
        except ValueError as e:
            print(f"Error: {e}")
            return 1

    return 0


def interactive_mode():
    """Run the simulator in interactive mode."""
    print("=== Dice Roll Simulator (Interactive Mode) ===")
    print("Type 'quit' or 'exit' to quit\n")

    while True:
        try:
            # Get number of dice
            count_input = input("How many dice? (default: 1): ").strip()
            if count_input.lower() in ['quit', 'exit']:
                print("Goodbye!")
                break

            count = int(count_input) if count_input else 1

            # Get number of sides
            sides_input = input("How many sides? (default: 6): ").strip()
            if sides_input.lower() in ['quit', 'exit']:
                print("Goodbye!")
                break

            sides = int(sides_input) if sides_input else 6

            # Roll and display
            result = roll_dice(sides=sides, count=count)
            display_result(result)

            print()  # Empty line for readability

        except ValueError as e:
            print(f"Error: {e}")
        except KeyboardInterrupt:
            print("\nGoodbye!")
            break


if __name__ == '__main__':
    exit(main())
