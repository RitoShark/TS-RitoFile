const { SO, Vector } = require('./dist/index.js');

console.log('=== Debug Line Parsing ===\n');

const contentWithVerts = `[ObjectBegin]
Name= Test
CentralPoint= 1.0000 2.0000 3.0000
Verts= 1
0.0000 0.0000 0.0000
Faces= 0
[ObjectEnd]`;

console.log('Original content:');
console.log(JSON.stringify(contentWithVerts));

const lines = contentWithVerts.split('\n').map(line => line.replace('\r', ''));
console.log('\nLines after split:');
lines.forEach((line, i) => {
  console.log(`${i}: ${JSON.stringify(line)}`);
});

console.log('\nParsing simulation:');
let index = 1;
while (index < lines.length) {
  const inp = lines[index].split(/\s+/).filter(s => s.length > 0);
  console.log(`Line ${index}: ${JSON.stringify(lines[index])}`);
  console.log(`  Parsed: ${JSON.stringify(inp)}`);
  
  if (inp.length === 0) {
    console.log('  -> Empty line, skipping');
    index++;
    continue;
  }
  
  if (inp[0] === 'Name=') {
    console.log('  -> Found Name');
  } else if (inp[0] === 'CentralPoint=') {
    console.log('  -> Found CentralPoint');
  } else if (inp[0] === 'Verts=') {
    console.log('  -> Found Verts');
    const vertex_count = parseInt(inp[1]);
    console.log(`  -> Vertex count: ${vertex_count}`);
    console.log(`  -> Will read lines ${index + 1} to ${index + vertex_count}`);
    
    for (let i = index + 1; i < index + 1 + vertex_count && i < lines.length; i++) {
      console.log(`    Reading vertex line ${i}: ${JSON.stringify(lines[i])}`);
      const inp2 = lines[i].split(/\s+/).filter(s => s.length > 0);
      console.log(`    Parsed vertex: ${JSON.stringify(inp2)}`);
    }
    
    index = index + vertex_count;
    console.log(`  -> New index: ${index}`);
    continue;
  } else if (inp[0] === 'Faces=') {
    console.log('  -> Found Faces');
  } else {
    console.log('  -> Unknown line type');
  }
  
  index++;
}