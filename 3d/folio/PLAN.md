# FOLIO: the plan

A workstation in three 20 cm squares. Packed, it is one stack 7.3 cm tall. Open, it is
three 9.4-inch screens, a full-size split keyboard and a deck of controls that goes wherever your hand is.

This is a design study. The shape, the hinges and the folding are modelled to scale in
[`src/folioModel.js`](src/folioModel.js). None of the electronics exist, and no price or date is implied.

## Where it came from

The first pass was [FOLIO / 03](https://folio-03-studio-series.ckluis.chatgpt.site). It had the right idea: three
equal modules, a hinge each, a deck you can move, and one desk shared by two computers. This pass keeps all of
that and changes what did not hold up in three dimensions.

| First pass | This pass | Why |
|---|---|---|
| Modules shown side by side, open or shut | They stack, separate, snap into a row and open | Carrying it is the point, so the model has to show it packed |
| Lid covers the whole square, with a deep chin under the screen | Lid covers the front three quarters and closes level with a fixed spine | No chin, the closed module is a plain slab, and the spine is thick enough for a fan and ports |
| Keys stand on top of the base | Keys sit in wells, tops level with the surface | The lid needs somewhere to close |
| Five letter columns a side, keys squeezed | 19 mm pitch, staggered rows, a navigation column | It should type like a desk keyboard |
| Raised knobs | Flat dials, flush, with a finger dimple | Raised knobs would hit the glass |
| Local, Host and Split explained in a diagram | The screens and key legends change color with the owner, and the laptop arrives | You can see who has the keyboard |
| Three editions with the same picture | Each edition opened up, with its own parts | The difference between them is entirely inside |

## Dimensions

| | |
|---|---|
| One module, closed | 20.4 × 20.4 × 2.4 cm |
| All three, stacked | 20.4 × 20.4 × 7.3 cm |
| Open | 61.2 cm wide, 20.4 cm deep |
| Each display | 19.2 × 14.4 cm, 4:3, 9.4 inches across |
| Target resolution | 1920 × 1440 each, 5760 × 1440 together |
| Key pitch | 19 mm typing keys, 17 mm deck keys |
| Trackpad | 150 × 80 mm |
| Hinge | One barrel, opens to 115° |

## How a module is built

From back to front:

- **Spine**, 4.4 cm deep and full height. Vents on top and behind, two USB-C ports, and on the deck module a third,
  ringed in orange, for the laptop. Boards, fans and heatsinks live here because nowhere else is tall enough.
- **Hinge**, an orange barrel across the width. It is the only color on the closed object.
- **Pan**, 1.5 cm high. Keys, dials and trackpad all sit at or below its surface.
- **Lid**, 7 mm. The glass clears the keys by half a millimetre.
- **Edges**, with contacts on both sides at the spine, so any module can sit next to any other.

## Two computers

| Mode | Who has what |
|---|---|
| Local | FOLIO's own computer has everything. Orange. |
| Host | One USB-C cable, and the laptop has all three screens, the keys and the trackpad. Blue. |
| Split | The laptop has two screens, FOLIO keeps the third. Input follows the color of the keys. |

Color carries the state so that a wrong keystroke in the wrong machine is hard to make. It needs a second cue for
people who cannot tell the two apart, so each screen also names its owner in the corner.

## Editions

| | Dock | Compute | Pro |
|---|---|---|---|
| Runs on its own | No | Yes | Yes |
| Modes | Host | Local, Host, Split | Local, Host, Split |
| Left module | Screen driver | Processor, fan, storage | Processor, fan, storage |
| Deck | Hub | Hub and computer switch | Hub, computer switch, small battery |
| Right module | Screen driver | Battery | Graphics and a second fan |

Pro gives up most of the battery for the graphics board. That is a real trade: it is a machine for a desk with a
socket nearby.

## What has to be proved, in order

1. **The edge joint.** Video, data and power across magnetic contacts, thousands of times, with lint in them. If it
   fails, fall back to two short cables at the rear and keep the rest.
2. **One cable for three screens.** 5760 × 1440 at 60 Hz and 24-bit color, with reduced blanking, is about 526 MHz
   of pixels, or 12.6 Gb/s. USB-C sharing its lanes with USB data leaves two DisplayPort 1.4 lanes, 12.96 Gb/s after
   encoding. It fits with about 3% to spare. Compression or all four lanes would make it comfortable.
3. **Heat.** One small blower per compute module in a 2.4 cm case. The first prototype should be a heater in a printed
   spine, to find the wattage before picking a chip.
4. **The panel.** 4:3 at 9.4 inches has to exist as a part, or the module changes size to suit one that does.
5. **Lending the graphics.** Needs PCIe over the cable and drivers that survive the card leaving. Macs with Apple
   silicon do not support external GPUs at all. Pro should be worth buying without it.

## First prototype

Three printed shells with real hinges and off-the-shelf split-keyboard switches, three small HDMI panels, and a
laptop doing the work. It answers the questions that matter most: does it feel solid as one desk, and is a low, wide
row of small screens a good place to spend a day?
