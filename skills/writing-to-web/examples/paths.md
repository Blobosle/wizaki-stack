# Where the arrows meet

Two sensors feed the same controller. The arrowheads tell us which device receives each reading.

## Reading a signal

```diagram
Light -> Controller <- Heat
```

The controller reads both sensors before it decides whether to open the blinds.

## Sending a command

```
Controller -> Motor -> Blinds
```

The motor moves the blinds in small steps. What happens if each step covers half the remaining distance? See [the geometric sum](limits.tex#sum).
