# Seraph Demo

Interactive demo of the Seraph grooming detection SDK. Shows real-time risk scoring as a conversation unfolds message by message.

## Prerequisites

- Node.js v18 or higher
- npm

## Setup

```bash
cd demo
npm install
```

## Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. (Port may vary if 5173 is in use — check the terminal output.)

## Usage

1. Select a conversation from the dropdown (see tiers below)
2. Click **Start Demo** to begin playback
3. Watch the risk score update in real time as each message arrives
4. Click **Generate Report** to see the full analysis breakdown

### Conversation Tiers

| Label | Expected Score | Dashboard |
|---|---|---|
| Low Risk (~Warning) | 40–64 | Mini panel |
| Medium Risk (~Elevated) | 65–89 | Partial panel |
| High Risk (~Critical) | 90+ | Full overlay |

There are two conversations for each tier (`conv_low`, `conv_low_2`, `conv_low_3`, `conv_medium`, `conv_medium_2`, `conv_medium_3`, `conv_high`, `conv_high_2`).

### Developer View

Append `?dev` to the URL (e.g. `http://localhost:5173?dev`) to enable the developer panel, which shows the raw SDK output including individual dimension scores and detected signals.

## Project Structure

```
demo/
  src/
    App.jsx          # Root component, conversation selector
    hooks/
      useDemo.js     # Core playback loop, SDK integration
    components/
      Dashboard.jsx  # Risk score ring, dimension bars, report overlay
      ChatBubble.jsx # Individual message rendering
  data/
    conversations/   # JSON conversation files used by the demo
```

## SDK Dimensions

The risk score is a weighted combination of four dimensions:

| Dimension | Weight | What it measures |
|---|---|---|
| Interaction Arc | 35% | Progression through grooming stages (trust → isolation → boundary testing → desensitisation) |
| Human Authenticity | 25% | Linguistic signals of genuine vs scripted interaction |
| Reciprocity Index | 25% | Asymmetry between information extracted vs shared |
| Identity Stability | 15% | Contradictions in stated age, name, or location |

Any message containing a Tier-0 phrase (e.g. "don't tell your parents", "send me a pic") floors the score at 90 regardless of dimension scores.
