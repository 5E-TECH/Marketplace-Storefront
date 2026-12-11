import { LEGAL_UI, type KvRow, type LegalBlock } from "@/lib/legal-texts";
import { supportPhone } from "@/lib/texts";
import { RichText } from "./rich-text";

/** Nom–qiymat qatorlari: kompyuter va planshetda ikki ustun, telefonda ustma-ust (sf-oferta 10-bo‘lim, sf-maxfiylik 2, 6). */
export function KvRows({ rows, className }: { rows: readonly KvRow[]; className?: string }) {
  if (!rows.length) return null;
  return (
    <dl className={`kv${className ? ` ${className}` : ""}`}>
      {rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd><RichText parts={row.value} /></dd></div>)}
    </dl>
  );
}

/**
 * Huquqiy sahifa bloklari (sf-oferta, sf-maxfiylik, sf-qaytarish-tartibi taxtalaridagi `is_cl`, `is_p`, `is_note`,
 * `is_kv`, `is_tb`, `is_cards`, `is_steps`, `is_link`). Jadval kompyuter va planshetda ustunli, telefonda har qator
 * ustma-ust — har katakda ustun nomi bilan (sf-maxfiylik.mobil).
 */
export function LegalBlocks({ blocks }: { blocks: readonly LegalBlock[] }) {
  return <>{blocks.map((block, index) => <Block key={index} block={block} />)}</>;
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case "clause":
      return <div className="clause"><span className="clause__n">{block.n}</span><p><RichText parts={block.text} /></p></div>;
    case "p":
      return <p className="legal-p"><RichText parts={block.text} /></p>;
    case "note":
      return <p className="legal-p legal-p--note"><RichText parts={block.text} /></p>;
    case "kv": {
      const phone = block.phone ? supportPhone() : null;
      const rows = phone && block.phone ? [...block.rows, { label: block.phone, value: [LEGAL_UI.phoneValue(phone)] }] : block.rows;
      return <KvRows rows={rows} />;
    }
    case "table":
      return (
        <div className={`ltable ltable--${block.grid}`} role="table">
          <div className="ltable__head" role="row">{block.cols.map((col) => <span key={col} role="columnheader">{col}</span>)}</div>
          {block.rows.map((row) => (
            <div className="ltable__row" role="row" key={row[0]}>
              {row.map((cell, index) => (
                <span key={index} role="cell">{index ? <span className="ltable__label">{block.cols[index]}</span> : null}{cell}</span>
              ))}
            </div>
          ))}
        </div>
      );
    case "cards":
      return (
        <div className={`lcards lcards--${block.look}`}>
          {block.items.map((item) => <div className="lcards__item" key={item.title}><p className="lcards__title">{item.title}</p><p className="lcards__text">{item.text}</p></div>)}
        </div>
      );
    case "steps":
      return (
        <ol className="lsteps">
          {block.items.map((item, index) => (
            <li key={item.title}><span className="num-steps__n">{index + 1}</span><div><p className="lsteps__title">{item.title}</p>{item.text ? <p className="lsteps__text">{item.text}</p> : null}</div></li>
          ))}
        </ol>
      );
    case "link":
      return <p className="legal-link"><a className="u-link" href={block.href}>{block.text}</a></p>;
  }
}
