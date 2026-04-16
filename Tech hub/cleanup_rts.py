
import os

filepath = r'c:\Users\kyere\OneDrive\Desktop\PROJECT FILES\Tech hub\ready-to-ship.html'

with open(filepath, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False

for line in lines:
    # Skip the redundant modal HTML block
    if '<!-- ── Auth Modal ───────────────────────────────' in line or 'class="modal-overlay" id="authModal"' in line:
        skip = True
        new_lines.append('    <!-- Dynamic Modals will be injected by hubmart-shared.js -->\n')
        continue
    if skip and '<!-- ── Back to Top ───────────────────────────────────── -->' in line: # End of redundant block
        skip = False
    
    if skip:
        continue
    
    # Skip the redundant script logic
    if 'let cart = [];' in line or 'const cartPanel = document.getElementById(\'cartPanel\');' in line:
        continue
    if 'function addToCart(name, price, img) {' in line:
        skip_func = True
        continue
    
    # This is a bit complex for a simple script, let's just do a string replacement for the most problematic parts
    new_lines.append(line)

# Final cleanup: Ensure renderRTS is called
content = "".join(new_lines)

# Remove the redundant Messaging and Cart sections
import re
content = re.sub(r'<!-- ── Messaging Panel ──.*?<div class="msg-panel-overlay" id="msgPanel">.*?</div>\s*</div>', '', content, flags=re.DOTALL)
content = re.sub(r'<!-- ── Cart Panel ──.*?<div class="cart-panel-overlay" id="cartPanel">.*?</div>\s*</div>', '', content, flags=re.DOTALL)

# Add the initialization script before </body>
init_script = """
    <script>
        window.addEventListener('load', () => {
            if (typeof renderRTS === 'function') renderRTS(rtsProducts);
            if (typeof renderSpecificGrid === 'function') {
                renderSpecificGrid(rtsProducts.filter(p => p.category === 'Womens Fashion'), 'ladiesGrid');
                renderSpecificGrid(rtsProducts.filter(p => p.category === 'Mens Fashion'), 'mensGrid');
            }
        });
    </script>
"""
content = content.replace('</body>', init_script + '\n</body>')

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
print("File processed successfully")
