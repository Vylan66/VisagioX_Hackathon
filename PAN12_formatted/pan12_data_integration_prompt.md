You are tasked with hooking up the dataset of PAN12 sexual predator identification logs into our live Demo Chat platform.

Our data has been preprocessed and saved as a uniform JSON format inside the root tracking repository (in the `pan12_formatted/` directory as `pan12_train.json` and `pan12_test.json`).
Each JSON file contains a list of conversations formatted as follows:
```json
[
  {
    "id": "conversation_id_string",
    "has_predator": true_or_false,
    "messages": [
      {
        "sender": "sender_id_string",
        "text": "The content of the message",
        "timestamp": "HH:MM"
      },
      ...
    ]
  },
  ...
]
```

### Your Tasks
1. **Load the Data**: Write logic to fetch/load `pan12_train.json` (or `pan12_test.json` depending on the demo). You will want to specifically filter for conversations where `"has_predator": true` to properly demonstrate the product.
2. **Conversation Selection**: Select a meaningful grooming conversation from the JSON array.
3. **Simulate Real-time Chat**: Implement a timer/interval that iterates over the `messages` array of the selected conversation.
    - Feed each message sequentially into the mock chat UI, making it appear as though the users are typing in real-time.
    - Each time a message is fed into the UI, it must be sent to `SafeLayer.analyse(message)` for processing.
    - Update the risk dashboard based on the scores returned.
4. **Implement the Sliding Window**: Remember that the score updates must happen sequentially using a sliding window. Each new message is classified in the context of the previous segment. A warning is triggered when multiple consecutive messages hit the grooming thresholds, preventing single-message false positives.

### Instructions summary
You are writing the integration mechanism that loops over the messages of a selected JSON object and pushes them out via our demo UI on a timer. Make sure to adhere to the architecture agreed upon between Person 1 (Detection Engine) and Person 2 (Frontend).
