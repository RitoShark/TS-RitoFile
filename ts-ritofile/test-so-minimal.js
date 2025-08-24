const { SO, Vector } = require('./dist/index.js');

console.log('=== Minimal SO Test ===\n');

try {
    console.log('Testing Vector creation...');
    const vec = new Vector(1.0, 2.0, 3.0);
    console.log('Vector created:', vec.x, vec.y, vec.z);

    console.log('Testing SO creation...');
    const so = new SO();
    console.log('SO created');

    console.log('Testing manual property assignment...');
    so.signature = '[ObjectBegin]';
    so.name = 'Test';
    so.central = new Vector(1.0, 2.0, 3.0);
    console.log('Properties assigned');

    console.log('Testing simple SCO content...');
    const simpleContent = '[ObjectBegin]\nName= Test\n[ObjectEnd]';
    const buffer = Buffer.from(simpleContent, 'ascii');

    console.log('Calling read_sco with simple content...');
    so.read_sco(undefined, buffer);
    console.log('Success! Name:', so.name);

} catch (error) {
    console.log('Error:', error.message);
    console.log('Stack:', error.stack);
}