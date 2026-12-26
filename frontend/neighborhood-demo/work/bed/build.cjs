const fs=require('fs'),ts=require('typescript')
const lib=require.resolve('three'),addon=require.resolve('three/examples/jsm/geometries/RoundedBoxGeometry.js')
let js='const mods={};function require(k){return mods[k]};'
for(let [k,f] of [['three',lib],['three/examples/jsm/geometries/RoundedBoxGeometry.js',addon],['./assets','assets.ts'],['./main','main.ts']]){
let code=fs.readFileSync(f,'utf8')
if(k!=='three')code=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
js+='(function(exports){'+code+'\n})(mods["'+k+'"]={});\n'}
fs.writeFileSync('203.html',fs.readFileSync('index.html','utf8').replace('<script type=module src="./main.ts"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script><!--'+fs.readFileSync('THREE-LICENSE.txt')+'-->'))
