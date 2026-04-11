import json
import os

input_file = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\PAN12_formatted\pan12_train.json"
output_file = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\PAN12_formatted\pan12_demo.json"

def create_demo():
    print("Loading large JSON...")
    
    if not os.path.exists(input_file):
        print(f"Error: {input_file} not found.")
        return
        
    with open(input_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
        
    demo_conversations = []
    pos_count = 0
    neg_count = 0
    
    # We want conversations that actually have some back and forth (e.g. > 10 messages)
    for conv in data:
        if len(conv['messages']) > 10:
            if conv.get('has_predator', False) and pos_count < 10:
                demo_conversations.append(conv)
                pos_count += 1
            elif not conv.get('has_predator', False) and neg_count < 10:
                demo_conversations.append(conv)
                neg_count += 1
                
        if pos_count == 10 and neg_count == 10:
            break
            
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(demo_conversations, f, ensure_ascii=False, indent=2)
        
    print(f"Created demo JSON with {len(demo_conversations)} conversations.")

if __name__ == "__main__":
    create_demo()
