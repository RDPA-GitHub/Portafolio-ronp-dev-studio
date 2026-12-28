import { Check, Lightbulb, Lock, Rocket, ShoppingBag, Sparkles, TrendingUp } from 'lucide-react';
import type { JourneyScene as SceneId, JourneyTexts } from './texts';
import styles from './JourneyScene.module.css';

interface Props {
  readonly scene: SceneId;
  readonly texts: JourneyTexts['scene'];
}

/** Escenas animadas del teléfono (decorativas: el contenedor es aria-hidden). Solo CSS. */
export function JourneyScene({ scene, texts }: Props) {
  switch (scene) {
    case 'chat':
      return (
        <div className={styles.chat}>
          {texts.chat.map((line, i) => (
            <p key={line} className={styles.bubble} data-from={i % 2 === 0 ? 'client' : 'studio'}>
              {line}
            </p>
          ))}
          <span className={styles.typing}>
            <i />
            <i />
            <i />
          </span>
        </div>
      );
    case 'proposal':
      return (
        <div className={styles.proposal}>
          <div className={styles.levels}>
            {texts.levels.map((level, i) => (
              <span key={level} className={styles.levelChip} data-chosen={i === 1 || undefined}>
                <span className={styles.levelBars}>
                  {[0, 1, 2].map((b) => (
                    <i key={b} data-on={b <= i || undefined} />
                  ))}
                </span>
                {level}
                {i === 1 && <span className={styles.ribbon}>{texts.chosen}</span>}
              </span>
            ))}
          </div>
          <ul className={styles.checklist}>
            {texts.proposalItems.map((item) => (
              <li key={item}>
                <span className={styles.tick}>
                  <Check />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <span className={styles.stamp}>{texts.proposalStamp}</span>
        </div>
      );
    case 'design':
      return (
        <div className={styles.design}>
          <span className={styles.designLabel} data-layer="wire">
            {texts.wireframe}
          </span>
          <span className={styles.designLabel} data-layer="ui">
            {texts.ui}
          </span>
          <div className={styles.mock} data-layer="wire">
            <i className={styles.mHeader} />
            <i className={styles.mHero} />
            <i className={styles.mCard} />
            <i className={styles.mCard} />
          </div>
          <div className={styles.mock} data-layer="ui">
            <span className={styles.uiHeader}>
              <ShoppingBag /> Aurora
            </span>
            <span className={styles.uiHero}>
              <Sparkles /> {texts.product}
            </span>
            <span className={styles.uiCard}>
              <i />
              <b>{texts.addToCart}</b>
            </span>
            <span className={styles.uiCard}>
              <i />
              <b>{texts.addToCart}</b>
            </span>
          </div>
          <span className={styles.cursor} />
        </div>
      );
    case 'build':
      return (
        <div className={styles.build}>
          <div className={styles.columns}>
            {texts.columns.map((column) => (
              <span key={column} className={styles.column}>
                {column}
              </span>
            ))}
          </div>
          <div className={styles.board}>
            {texts.tasks.map((task) => (
              <span key={task} className={styles.task}>
                {task}
              </span>
            ))}
          </div>
          <span className={styles.buildBar}>
            <i />
          </span>
          <code className={styles.code}>
            <span>{'<Catalogo />'}</span>
            <span>{'<Carrito />'}</span>
            <span>{'pagos.ok ✓'}</span>
          </code>
        </div>
      );
    case 'tests':
      return (
        <div className={styles.tests}>
          <ul className={styles.testList}>
            {texts.testItems.map((item) => (
              <li key={item}>
                <span className={styles.spinner} />
                <span className={styles.tick}>
                  <Check />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <span className={styles.ring}>
            <svg viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="27" />
              <circle cx="32" cy="32" r="27" pathLength="100" />
            </svg>
            <span className={styles.ringLabel}>
              <Check />
              {texts.score}
            </span>
          </span>
        </div>
      );
    case 'launch':
      return (
        <div className={styles.launch}>
          <span className={styles.browser}>
            <Lock /> aurora.example
          </span>
          <span className={styles.rocket}>
            <Rocket />
          </span>
          <p className={styles.online}>{texts.online}</p>
          <span className={styles.confetti}>
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <span className={styles.order}>
            <ShoppingBag /> {texts.order}
          </span>
        </div>
      );
    case 'growth':
      return (
        <div className={styles.growth}>
          <span className={styles.chartHead}>
            <TrendingUp /> {texts.visits}
            <small>{texts.sampleData}</small>
          </span>
          <span className={styles.chart}>
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <span className={styles.idea}>
            <Lightbulb /> {texts.idea}
          </span>
        </div>
      );
  }
}
