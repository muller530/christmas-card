import { MusicBoxAudio } from './audio.js';
import { ChristmasTreeScene } from './treeScene.js';

const DEFAULT_DATA = {
  to: '亲爱的朋友',
  msg: '愿这个冬天的每一片雪花，都带着温暖与好运落向你。祝你圣诞快乐，岁岁常欢愉，万事皆胜意！',
  from: '你的朋友'
};

function getParamsData() {
  const params = new URLSearchParams(window.location.search);
  return {
    to: params.get('to')?.trim() || DEFAULT_DATA.to,
    msg: params.get('msg')?.trim() || DEFAULT_DATA.msg,
    from: params.get('from')?.trim() || DEFAULT_DATA.from
  };
}

function buildShareUrl(data) {
  const url = new URL(window.location.href);
  url.searchParams.set('to', data.to);
  url.searchParams.set('msg', data.msg);
  url.searchParams.set('from', data.from);
  return url.toString();
}

function init() {
  let cardData = getParamsData();
  let isOpened = false;

  const container = document.getElementById('canvas-container');
  const introOverlay = document.getElementById('intro-overlay');
  const greetingCard = document.getElementById('greeting-card');
  const interactionHint = document.getElementById('interaction-hint');

  const introRecipient = document.getElementById('intro-recipient');
  const cardRecipient = document.getElementById('card-recipient');
  const cardMessage = document.getElementById('card-message');
  const cardSender = document.getElementById('card-sender');

  const btnOpenCard = document.getElementById('btn-open-card');
  const btnCloseCard = document.getElementById('btn-close-card');
  const btnToggleCard = document.getElementById('btn-toggle-card');
  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = btnSound.querySelector('.icon-sound-on');
  const iconSoundOff = btnSound.querySelector('.icon-sound-off');

  const btnCustomize = document.getElementById('btn-customize');
  const customizeModal = document.getElementById('customize-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const customizeForm = document.getElementById('customize-form');
  const inputTo = document.getElementById('input-to');
  const inputMsg = document.getElementById('input-msg');
  const inputFrom = document.getElementById('input-from');
  const btnPreviewCard = document.getElementById('btn-preview-card');
  const copyFeedback = document.getElementById('copy-feedback');

  function applyCardData(data) {
    cardData = { ...data };
    introRecipient.textContent = data.to;
    cardRecipient.textContent = data.to;
    cardMessage.textContent = data.msg;
    cardSender.textContent = data.from;
    document.title = `Merry Christmas · 送给 ${data.to} 的圣诞贺卡`;
  }

  applyCardData(cardData);

  const audio = new MusicBoxAudio();
  const scene = new ChristmasTreeScene(container, () => {
    audio.playSparkle();
  });

  // Open gift intro
  btnOpenCard.addEventListener('click', () => {
    if (isOpened) return;
    isOpened = true;

    audio.playOpenChime();
    audio.startMelody();
    scene.revealTree();

    introOverlay.classList.add('is-closing');
    window.setTimeout(() => {
      introOverlay.style.display = 'none';
    }, 800);

    window.setTimeout(() => {
      greetingCard.classList.remove('hidden');
      btnToggleCard.classList.remove('hidden');
      interactionHint.classList.remove('hidden');
    }, 950);
  });

  // Toggle greeting card visibility
  btnCloseCard.addEventListener('click', () => {
    greetingCard.classList.add('hidden');
  });

  btnToggleCard.addEventListener('click', () => {
    greetingCard.classList.toggle('hidden');
  });

  // Toggle sound
  btnSound.addEventListener('click', () => {
    const muted = audio.toggleMute();
    iconSoundOn.classList.toggle('hidden', muted);
    iconSoundOff.classList.toggle('hidden', !muted);
  });

  // Customize modal
  function openModal() {
    inputTo.value = cardData.to;
    inputMsg.value = cardData.msg;
    inputFrom.value = cardData.from;
    copyFeedback.textContent = '';
    customizeModal.classList.remove('hidden');
  }

  function closeModal() {
    customizeModal.classList.add('hidden');
  }

  btnCustomize.addEventListener('click', openModal);
  btnCloseModal.addEventListener('click', closeModal);
  customizeModal.addEventListener('click', (e) => {
    if (e.target === customizeModal) closeModal();
  });

  function readFormData() {
    return {
      to: inputTo.value.trim() || DEFAULT_DATA.to,
      msg: inputMsg.value.trim() || DEFAULT_DATA.msg,
      from: inputFrom.value.trim() || DEFAULT_DATA.from
    };
  }

  btnPreviewCard.addEventListener('click', () => {
    const nextData = readFormData();
    applyCardData(nextData);
    window.history.replaceState(null, '', buildShareUrl(nextData));
    copyFeedback.textContent = '已应用到当前贺卡预览 ✨';
  });

  customizeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nextData = readFormData();
    applyCardData(nextData);
    const shareUrl = buildShareUrl(nextData);
    window.history.replaceState(null, '', shareUrl);

    try {
      await navigator.clipboard.writeText(shareUrl);
      copyFeedback.textContent = '专属分享链接已复制！快去发给朋友吧 🎄';
    } catch {
      copyFeedback.textContent = '已更新地址栏链接，请直接复制浏览器地址分享 ✨';
    }
  });
}

init();
