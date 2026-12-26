// Copia el transcodificador de Basis Universal que trae three.js y quita sus dos usos de `new Function`.
// La política de seguridad de la web (Content-Security-Policy) no permite crear código al vuelo, y así no hay que rebajarla.
// Uso: node transcodificador.mjs directorio-de-salida
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {join} from 'node:path'
const out=process.argv[2],from=new URL('./node_modules/three/examples/jsm/libs/basis/',import.meta.url)
let code=fs.readFileSync(new URL('basis_transcoder.js',from),'utf8')
const change=(a,b)=>{assert.equal(code.split(a).length,2,'three.js trae otro transcodificador: revisar '+a.slice(0,60));code=code.replace(a,()=>b)}
// Llamadas de JavaScript a C++: los mismos pasos que el cuerpo que se generaba como texto.
change('let[args,invokerFnBody]=createJsInvoker(argTypes,isClassMethodFunc,returns,isAsync);args.push(invokerFnBody);var invokerFn=newFunc(Function,args)(...closureArgs);',
`var invokerFn=function(...given){
  if(given.length!==argCount-2)throwBindingError('function '+humanName+' called with '+given.length+' arguments, expected '+(argCount-2));
  var stack=needsDestructorStack?[]:null,wired=[];
  if(isClassMethodFunc)wired.push(argTypes[1].toWireType(stack,this));
  for(var i=2;i<argCount;++i)wired.push(argTypes[i].toWireType(stack,given[i-2]));
  var rv=cppInvokerFunc(cppTargetFunc,...wired);
  if(needsDestructorStack)runDestructors(stack);
  else for(var i=isClassMethodFunc?1:2;i<argCount;++i)if(argTypes[i].destructorFunction!==null)argTypes[i].destructorFunction(wired[isClassMethodFunc?i-1:i-2]);
  if(returns)return argTypes[0].fromWireType(rv);
};`)
// Llamadas de C++ a JavaScript.
change('params.push(functionBody);var invokerFunction=newFunc(Function,params)(...args);',
`var invokerFunction=(obj,func,destructorsRef,args)=>{
  var given=[],at=0;
  for(var i=0;i<argCount;++i){given.push(types[i].readValueFromPointer(args+at));at+=types[i].argPackAdvance}
  var rv=kind===1?reflectConstruct(func,given):kind===0?func.call(obj,...given):func.call(...given);
  if(!retType.isVoid)return emval_returnValue(retType,destructorsRef,rv);
};`)
assert(!/newFunc\(Function|new Function|\beval\(/.test(code))
fs.writeFileSync(join(out,'basis_transcoder.js'),code)
fs.copyFileSync(new URL('basis_transcoder.wasm',from),join(out,'basis_transcoder.wasm'))
