import xml.etree.ElementTree as ET
import json
import os

def parse_corpus(xml_path, predators_file, out_path):
    print(f"Parsing {xml_path}...")
    
    # Load predators
    predators = set()
    if os.path.exists(predators_file):
        with open(predators_file, 'r', encoding='utf-8') as f:
            for line in f:
                predators.add(line.strip())
                
    # Iterparse to save memory
    context = ET.iterparse(xml_path, events=('end',))
    
    parsed_conversations = []
    
    for event, elem in context:
        if elem.tag == 'conversation':
            conv_id = elem.attrib.get('id', '')
            
            messages = []
            has_predator = False
            for msg_elem in elem.findall('message'):
                author_elem = msg_elem.find('author')
                time_elem = msg_elem.find('time')
                text_elem = msg_elem.find('text')
                
                author = author_elem.text if author_elem is not None and author_elem.text else ''
                time_val = time_elem.text if time_elem is not None and time_elem.text else ''
                text_val = text_elem.text if text_elem is not None and text_elem.text else ''
                
                if author in predators:
                    has_predator = True
                    
                messages.append({
                    "sender": author,
                    "text": text_val,
                    "timestamp": time_val
                })
                
            parsed_conversations.append({
                "id": conv_id,
                "has_predator": has_predator,
                "messages": messages
            })
            
            # Clear element from memory to avoid excessive RAM usage
            elem.clear()
            
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(parsed_conversations, f, ensure_ascii=False, indent=2)
        
    print(f"Saved {len(parsed_conversations)} conversations to {out_path}.")

if __name__ == "__main__":
    train_xml = r"C:\Users\rober\Desktop\hackathon\pan12-sexual-predator-identification-test-and-training\pan12-sexual-predator-identification-training-corpus-2012-05-01\pan12-sexual-predator-identification-training-corpus-2012-05-01.xml"
    train_predators = r"C:\Users\rober\Desktop\hackathon\pan12-sexual-predator-identification-test-and-training\pan12-sexual-predator-identification-training-corpus-2012-05-01\pan12-sexual-predator-identification-training-corpus-predators-2012-05-01.txt"
    train_out = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\pan12_formatted\pan12_train.json"
    
    os.makedirs(r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\pan12_formatted", exist_ok=True)
    
    if os.path.exists(train_xml):
        parse_corpus(train_xml, train_predators, train_out)
        
    test_xml = r"C:\Users\rober\Desktop\hackathon\pan12-sexual-predator-identification-test-and-training\pan12-sexual-predator-identification-test-corpus-2012-05-21\pan12-sexual-predator-identification-test-corpus-2012-05-17.xml"
    test_predators = r"C:\Users\rober\Desktop\hackathon\pan12-sexual-predator-identification-test-and-training\pan12-sexual-predator-identification-test-corpus-2012-05-21\pan12-sexual-predator-identification-groundtruth-problem1.txt"
    test_out = r"c:\Users\rober\Desktop\hackathon\VisagioX_Hackathon\pan12_formatted\pan12_test.json"
    
    if os.path.exists(test_xml):
        parse_corpus(test_xml, test_predators, test_out)
