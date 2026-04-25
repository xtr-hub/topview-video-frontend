import '/lib/api.js';
import '/lib/common.js';

document.addEventListener('DOMContentLoaded', function () {
  Common.initTheme();

  if (!API.isLoggedIn()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => Common.toggleTheme());
  }

  const uploadArea = document.getElementById('upload-area');
  const videoFileInput = document.getElementById('video-file');
  const uploadProgress = document.getElementById('upload-progress');
  const fileName = document.getElementById('file-name');
  const progressPercent = document.getElementById('progress-percent');
  const progressFill = document.getElementById('progress-fill');
  const videoInfoForm = document.getElementById('video-info-form');
  const submitBtn = document.getElementById('submit-btn');
  const cancelInfo = document.getElementById('cancel-info');
  const coverUpload = document.getElementById('cover-upload');
  const coverInput = document.getElementById('video-cover-input');
  const coverPreview = document.getElementById('cover-preview');
  const coverPlaceholder = document.getElementById('cover-placeholder');

  let selectedVideoFile = null;
  let selectedCoverFile = null;

  uploadArea.addEventListener('click', () => videoFileInput.click());

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });
  uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
  });

  videoFileInput.addEventListener('change', (e) => {
    if (e.target.files.length) handleFile(e.target.files[0]);
  });

  function handleFile(file) {
    if (!file) return;
    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) { Common.showToast('文件超过 500MB 限制', 'error'); return; }

    selectedVideoFile = file;
    uploadArea.style.display = 'none';
    uploadProgress.style.display = 'block';
    fileName.textContent = file.name;
    videoInfoForm.style.display = 'block';
    progressPercent.textContent = '0%';
    progressFill.style.width = '0%';
  }

  coverUpload.addEventListener('click', () => coverInput.click());
  coverInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    selectedCoverFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => {
      coverPreview.src = ev.target.result;
      coverPreview.style.display = 'block';
      coverPlaceholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
  });

  cancelInfo.addEventListener('click', () => {
    Common.showConfirm('确定要取消上传吗？', () => {
      window.location.href = '/index.html';
    });
  });

  videoInfoForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!selectedVideoFile) { Common.showToast('请选择视频文件', 'error'); return; }

    const title = document.getElementById('video-title').value.trim();
    const remark = document.getElementById('video-remark').value.trim();
    if (!title) { Common.showToast('请输入视频标题', 'error'); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = '上传中...';

    try {
      await API.uploadVideo(selectedVideoFile, title, selectedCoverFile, remark, (percent) => {
        progressPercent.textContent = Math.round(percent) + '%';
        progressFill.style.width = percent + '%';
      });
      Common.showToast('上传成功！', 'success');
      setTimeout(() => { window.location.href = '/index.html'; }, 1000);
    } catch (error) {
      Common.showToast(error.message || '上传失败', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = '✨ 发布视频';
    }
  });
});
