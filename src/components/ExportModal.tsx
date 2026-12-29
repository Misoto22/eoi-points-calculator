'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Modal, Skeleton, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { Download } from 'lucide-react';
import type { Evaluation } from '@/lib/points';
import { drawCard, ensureCardFonts } from '@/lib/exportCard';
import type { CardLabels } from '@/lib/exportCard';
import type { CardTheme } from '@/data/cardThemes';
import { todayLabel } from './Header';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  evaluation: Evaluation;
  goal: number;
}

const BD_KEYS = [
  'age', 'english', 'education', 'partnerStatus',
  'stem', 'ausStudy', 'regionalStudy', 'communityLanguage',
  'ausWork', 'overseasWork', 'professionalYear',
];

export default function ExportModal({ open, onClose, evaluation, goal }: ExportModalProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('zh') ? 'zh' : 'en';

  const [cardTheme, setCardTheme] = useState<CardTheme>('light');
  const [img, setImg] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setImg('');
    (async () => {
      await ensureCardFonts();
      if (cancelled) return;
      const labels: CardLabels = {
        title: t('title'),
        totalCaps: t('totalCaps'),
        points: t('points'),
        cardGoal: t('cardGoal'),
        cardMin: t('cardMin'),
        noBestPath: t('noBestPath'),
        bestPathPrefix: t('bestPathPrefix'),
        cardEmpty: t('cardEmpty'),
        cardShared: t('cardShared'),
        sharedSubtotal: t('sharedSubtotal'),
        breakdown: Object.fromEntries(BD_KEYS.map((k) => [k, t(`bd.${k}`)])),
        cardPathways: t('cardPathways'),
        jobBase: t('jobBase'),
        noOccName: t('noOccName'),
        cardFoot: t('cardFoot'),
      };
      const canvas = drawCard({ evaluation, goal, lang, theme: cardTheme, labels, dateLabel: todayLabel() });
      canvasRef.current = canvas;
      setImg(canvas.toDataURL('image/png'));
    })();
    return () => { cancelled = true; };
  }, [open, cardTheme, lang, evaluation, goal, t]);

  const download = () => {
    if (!canvasRef.current) return;
    const a = document.createElement('a');
    const unit = lang === 'zh' ? '分' : 'pts';
    // Filename carries the bare score — same figure every other surface shows
    a.download = `EOI-${evaluation.bareScore}${unit}-${todayLabel().replace(/\./g, '-')}.png`;
    a.href = canvasRef.current.toDataURL('image/png');
    a.click();
  };

  return (
    <Modal.Backdrop variant="blur" isOpen={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Modal.Container size="sm" placement="center">
        <Modal.Dialog>
          <Modal.CloseTrigger aria-label={t('close')} />
          <Modal.Header>
            <Modal.Heading>{t('exportBtn')}</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            {img ? (
              /* Canvas-generated preview, not a static asset */
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={img} alt={t('cardPreviewAlt')} className="mx-auto block max-h-[60vh] max-w-full rounded-2xl border border-border" />
            ) : (
              <Skeleton className="aspect-[3/4] max-h-[60vh] w-full rounded-2xl" />
            )}
          </Modal.Body>
          <Modal.Footer className="justify-between">
            <ToggleButtonGroup
              aria-label={t('themeHint')}
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[cardTheme]}
              onSelectionChange={(keys) => {
                const [next] = keys;
                if (next === 'light' || next === 'dark') setCardTheme(next);
              }}
            >
              <ToggleButton id="light">{t('cardLight')}</ToggleButton>
              <ToggleButton id="dark">{t('cardDark')}</ToggleButton>
            </ToggleButtonGroup>
            <Button onPress={download} isDisabled={!img}>
              <Download aria-hidden="true" />
              {t('download')}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
