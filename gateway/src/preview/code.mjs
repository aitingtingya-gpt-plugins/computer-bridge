import hl from 'highlight.js/lib/core';
import js from 'highlight.js/lib/languages/javascript';import py from 'highlight.js/lib/languages/python';import ts from 'highlight.js/lib/languages/typescript';import c from 'highlight.js/lib/languages/cpp';import xml from 'highlight.js/lib/languages/xml';import css from 'highlight.js/lib/languages/css';import json from 'highlight.js/lib/languages/json';import bash from 'highlight.js/lib/languages/bash';import sql from 'highlight.js/lib/languages/sql';import yaml from 'highlight.js/lib/languages/yaml';
const langs={js,py,ts,cpp:c,xml,css,json,bash,sql,yaml};for(const [name,language] of Object.entries(langs))hl.registerLanguage(name,language);
export function codeMarkup(text,ext){const lang=({jsx:'js',tsx:'ts',html:'xml',htm:'xml',svg:'xml',xhtml:'xml',c:'cpp',cc:'cpp',h:'cpp',hpp:'cpp',yml:'yaml',sh:'bash',zsh:'bash'})[ext]||ext;
 if(!langs[lang]||text.length>100000)return '';return hl.highlight(text,{language:lang,ignoreIllegals:true}).value;}
