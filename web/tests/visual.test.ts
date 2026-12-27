import {it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Visual from '../src/Visual';
import {defaults,tools} from '../src/tools';
it('renders the visual component for every calculator without throwing',()=>{
 for(const tool of tools){
  const data=defaults(tool);
  const r=tool.calculate(data);
  expect(()=>renderToStaticMarkup(createElement(Visual,{tool,data,r,t:s=>s}))).not.toThrow();
 }
});
