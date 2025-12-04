# Dice Roll Simulator

A simple command-line dice rolling simulator that supports various dice types (d6, d20, d100, etc.).

## Features

- Roll any type of dice with custom number of sides
- Roll multiple dice at once
- Interactive mode for continuous rolling
- Command-line interface for quick rolls
- Displays individual rolls and totals

## Usage

### Basic Usage

Roll a single 6-sided die:
```bash
python3 dice_simulator.py
```

### Command-Line Options

Roll a 20-sided die:
```bash
python3 dice_simulator.py -s 20
```

Roll three 6-sided dice:
```bash
python3 dice_simulator.py -c 3
```

Roll four 8-sided dice:
```bash
python3 dice_simulator.py -c 4 -s 8
```

### Interactive Mode

Run in interactive mode for continuous rolling:
```bash
python3 dice_simulator.py --interactive
```

In interactive mode, you'll be prompted to enter the number of dice and sides for each roll.

## Options

- `-s, --sides`: Number of sides on the dice (default: 6)
- `-c, --count`: Number of dice to roll (default: 1)
- `--interactive`: Run in interactive mode
- `-h, --help`: Show help message

## Examples

```bash
# Roll a standard d6
python3 dice_simulator.py

# Roll a d20 (common in RPGs)
python3 dice_simulator.py -s 20

# Roll 3d6 (three six-sided dice)
python3 dice_simulator.py -c 3

# Roll 2d10
python3 dice_simulator.py -c 2 -s 10

# Roll a d100 (percentile dice)
python3 dice_simulator.py -s 100
```

## Requirements

- Python 3.6 or higher
- No external dependencies required
