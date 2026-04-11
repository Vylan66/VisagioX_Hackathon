import json
import os

input_file = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\PAN12_formatted\pan12_demo.json"
output_file = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\PAN12_formatted\demo_message_stream.json"

def create_mini_stream():
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    # Find the first grooming conversation to use as our "mini" stream target
    target_conv = None
    for conv in data:
        if conv.get("has_predator") == True:
            target_conv = conv
            break
            
    if not target_conv:
        print("No predator conversation found.")
        return
        
    # Extract just the flat array of messages
    messages = target_conv["messages"]
    
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(messages, f, ensure_ascii=False, indent=2)
        
    print(f"Created a flat, mini stream of {len(messages)} messages for the model.")

if __name__ == "__main__":
    create_mini_stream()
