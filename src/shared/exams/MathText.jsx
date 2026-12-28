import {westernDigits,easternDigits} from '../i18n/easternDigits.js';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import './exams.css';

// Text remains escaped by React; only bounded KaTeX output is inserted as markup.
export default function MathText({ children = '' }) {
  return <span className="exam-math-text">{String(children).split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g).map((part, i) => {
    if (!part.startsWith('$') || !part.endsWith('$') || part.length < 3) return part.split(/((?:^|(?<=[\s(،=:]))[+−-][0-9٠-٩]+(?:[.٫][0-9٠-٩]+)?)/gu).map((v,j)=>j%2?<bdi dir="rtl" key={i+'-'+j}>{v}</bdi>:v);
    const block = part.startsWith('$$'), expression = part.slice(block ? 2 : 1, block ? -2 : -1);
    if (expression.length > 2000) return part;
    try {
      const html = katex.renderToString(westernDigits(expression), { output:'mathml', displayMode: block, throwOnError: false, trust: false, strict: 'ignore', maxExpand: 100, maxSize: 10, macros: {} });
      // Native RTL MathML lays out fractions, limits and columns without reversing digits.
      const markup=html.replace('<math ', '<math dir="rtl" ')
        .replace(/<(mn|mtext)>([^<]*)<\/\1>/g,(_,tag,text)=>'<'+tag+'>'+easternDigits(text)+'</'+tag+'>');
      return <span key={i} dir="rtl" className="exam-formula" dangerouslySetInnerHTML={{ __html: markup }} />;
    } catch { return part; }
  })}</span>;
}
