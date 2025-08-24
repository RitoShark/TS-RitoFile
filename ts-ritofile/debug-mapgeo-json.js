const { 
  MAPGEO, 
  MAPGEOModel, 
  MAPGEOVertex
} = require('./dist/index.js');
const { Vector } = require('./dist/index.js');

const mapgeo = new MAPGEO();
mapgeo.signature = 'OEGM';
mapgeo.version = 17;
mapgeo.models = [];

const model = new MAPGEOModel();
model.name = 'TestModel';
model.vertices = [new MAPGEOVertex()];
model.vertices[0].value = { Position: new Vector(1, 2, 3) };
model.indices = [0, 1, 2];
mapgeo.models.push(model);

const json = mapgeo.toJSON();

console.log('Full JSON structure:');
console.log(JSON.stringify(json, null, 2));

console.log('\nModel vertices:');
console.log(json.models[0].vertices);

console.log('\nModel indices:');
console.log(json.models[0].indices);