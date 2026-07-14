const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const lines = code.split('\\n');
let newLines = [];
let skip = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('                            </div>') && lines[i+1] && lines[i+1].includes('                          </div>') && lines[i+2] && lines[i+2].includes('                            </div>') && lines[i+3] && lines[i+3].includes('                          </div>')) {
    newLines.push(lines[i]);
    newLines.push(lines[i+1]);
    i += 3;
    continue;
  }
  newLines.push(lines[i]);
}
fs.writeFileSync('src/App.tsx', newLines.join('\\n'));
