import styles from './AdPreview.module.css';

interface Props {
  title: string;
  description: string;
  imageUrl: string;
  destinationUrl: string;
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'destination';
  }
}

export default function AdPreview({ title, description, imageUrl, destinationUrl }: Props) {
  return (
    <aside className={styles.card} aria-label="Advertisement preview">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imageUrl ? <img className={styles.image} src={imageUrl} alt="" /> : <div className={styles.image} />}
      <div className={styles.body}>
        <span className={styles.label}>Advertisement</span>
        <strong className={styles.line}>{title || 'Promotional title'}</strong>
        <span className={styles.text}>{description || 'Promotional message'}</span>
        <span className={styles.link}>Visit {hostOf(destinationUrl)} ↗</span>
      </div>
    </aside>
  );
}
