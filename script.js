let pages = Array.from(document.querySelectorAll('.page')); 

const nicknameModal = document.getElementById('nicknameModal');
const nicknameInput = document.getElementById('nicknameInput');
const saveNicknameBtn = document.getElementById('saveNicknameBtn');
const nicknameDisplay = document.getElementById('nicknameDisplay');

const adminBtn = document.getElementById('adminBtn');
const adminModal = document.getElementById('adminModal');
const adminPassword = document.getElementById('adminPassword');
const adminLoginBtn = document.getElementById('adminLoginBtn');
const adminPanel = document.getElementById('adminPanel');
const changeNicknameBtn = document.getElementById('changeNicknameBtn');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

const boardInput = document.getElementById('boardInput');
const boardPostBtn = document.getElementById('boardPostBtn');
const boardList = document.getElementById('boardList');

const reviewText = document.getElementById('reviewText');
const reviewRating = document.getElementById('reviewRating');
const reviewSubmitBtn = document.getElementById('reviewSubmitBtn');
const reviewList = document.getElementById('reviewList');

const totalCounter = document.getElementById('totalCounter');
const loginButton = document.getElementById('loginButton');
const registerButton = document.getElementById('registerButton');

const homeTitle = document.getElementById('homeTitle');
const homeContent = document.getElementById('homeContent');
const editContentBtn = document.getElementById('editContentBtn');
const editMenuBtn = document.getElementById('editMenuBtn');
const navMenu = document.getElementById('navMenu'); 

const reviewImageInput = document.getElementById('reviewImageInput');

const resetContentBtn = document.getElementById('resetContentBtn');
const resetMenuBtn = document.getElementById('resetMenuBtn');

// 게시판/리뷰 초기화 버튼 DOM
const resetBoardBtn = document.getElementById('resetBoardBtn');
const resetReviewBtn = document.getElementById('resetReviewBtn');


const ADMIN_PASSWORD = '!dhks30151109';
let isAdmin = false;
const SESSION_TIMEOUT = 60 * 60 * 1000;
let timeoutChecker;


// --- 초기값 데이터 ---
const DEFAULT_HOME_DATA = {
    title: '홈 🏠',
    content: '☕ 카페에 오신 걸 환영합니다!'
};
const DEFAULT_MENU_ITEMS = [
    { name: '홈', page: 'home', visible: true, order: 1 },
    { name: '게시판', page: 'board', visible: true, order: 2 },
    { name: '리뷰', page: 'review', visible: true, order: 3 },
];

const DEFAULT_BOARD_ITEMS = [
    { nickname: 'Admin', text: '환영합니다! 게시판 초기 글입니다. 수정/삭제 테스트를 해보세요.', timestamp: new Date().toISOString() }
];
const DEFAULT_REVIEW_ITEMS = [
    { nickname: 'Admin', text: '기본 리뷰입니다. 별점 5점! 관리자만 수정/초기화 가능합니다.', rating: 5, imageURL: null, timestamp: new Date().toISOString() }
];


// --- Local Storage 관련 함수 ---
const loadData = (key, defaultValue) => {
  const data = localStorage.getItem(key);
  try {
    return data ? JSON.parse(data) : defaultValue;
  } catch (e) {
    console.error(`Error loading data for key ${key}:`, e);
    return defaultValue;
  }
};

const saveData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch(e) {
    alert('저장 공간이 부족하거나 손상되었습니다.');
    console.error('Local storage full or corrupted:', e);
  }
};

// --- 데이터 모델 ---
let boardItems = loadData('boardItems', DEFAULT_BOARD_ITEMS);
let reviewItems = loadData('reviewItems', DEFAULT_REVIEW_ITEMS);
let counterData = loadData('counterData', {
    total: 7, // 요청 값: 7
    today: 2, // 요청 값: 2
    lastVisitDate: new Date().toDateString()
});

let menuItems = loadData('menuItems', DEFAULT_MENU_ITEMS).filter(item => item.page !== 'event' && item.page !== 'gallery');

let homeData = loadData('homeData', DEFAULT_HOME_DATA);


// --- 렌더링 함수 ---

const renderMenu = () => {
    navMenu.innerHTML = ''; 

    const sortedMenu = menuItems.sort((a, b) => a.order - b.order);

    sortedMenu.forEach(item => {
        if (item.visible) {
            const link = document.createElement('a');
            link.href = '#';
            link.textContent = item.name;
            link.setAttribute('data-page', item.page);

            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                pages.forEach(p => p.classList.remove('active'));
                
                const targetPage = document.getElementById(page);
                if (targetPage) {
                   targetPage.classList.add('active');
                }
            });
            navMenu.appendChild(link);
        }
    });
};

const renderHome = () => {
    if (homeTitle) homeTitle.textContent = homeData.title;
    if (homeContent) homeContent.textContent = homeData.content;
};

const renderBoard = () => {
    if (!boardList) return;
    boardList.innerHTML = '';
    
    // 복사본을 만들어 역순으로 처리 (최신글 위로)
    [...boardItems].reverse().forEach((item, reverseIndex) => {
        const index = boardItems.length - 1 - reverseIndex;

        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = `${item.nickname}: ${item.text}`;
        
        const buttonContainer = document.createElement('div');
        buttonContainer.style.display = 'flex';
        buttonContainer.style.alignItems = 'center';

        // 수정 버튼 (Admin only)
        if (isAdmin) {
            const editBtn = document.createElement('button');
            editBtn.textContent = '수정';
            editBtn.className = 'edit-btn';
            editBtn.addEventListener('click', () => {
                const newText = prompt(`게시글 수정: ${item.text}`, item.text);
                if (newText && newText.trim()) {
                    boardItems[index].text = newText.trim();
                    saveData('boardItems', boardItems);
                    renderBoard();
                }
            });
            buttonContainer.appendChild(editBtn);
        }
        
        // 삭제 버튼
        const delBtn = document.createElement('button');
        delBtn.textContent = '삭제';
        delBtn.className = 'delete-btn';
        delBtn.addEventListener('click', () => {
            if (isAdmin || item.nickname === localStorage.getItem('nickname')) {
                boardItems.splice(index, 1); 
                saveData('boardItems', boardItems);
                renderBoard();
            } else {
                alert('자신의 글이나 관리자만 삭제할 수 있습니다.');
            }
        });
        buttonContainer.appendChild(delBtn);

        li.appendChild(span);
        li.appendChild(buttonContainer);
        boardList.appendChild(li);
    });
};

const renderReview = () => {
    if (!reviewList) return;
    reviewList.innerHTML = '';
    
    // 최신 리뷰가 위로 오도록 역순으로 반복
    [...reviewItems].reverse().forEach((item, reverseIndex) => {
        const originalIndex = reviewItems.length - 1 - reverseIndex;

        const li = document.createElement('li');
        
        // 1. 사진 첨부 (있을 경우)
        if (item.imageURL) { 
            const img = document.createElement('img');
            img.src = item.imageURL; 
            img.alt = '첨부된 리뷰 사진';
            li.appendChild(img);
        }

        // 2. 리뷰 내용
        const stars = '★'.repeat(item.rating) + '☆'.repeat(5 - item.rating);
        const span = document.createElement('span');
        span.textContent = `${item.nickname} [${stars}] - ${item.text}`;
        li.appendChild(span);
        
        // 버튼 컨테이너 (정렬을 위해)
        const buttonContainer = document.createElement('div');
        buttonContainer.style.display = 'flex';
        buttonContainer.style.alignSelf = 'flex-end'; // 오른쪽 정렬

        // 수정 버튼 (Admin only)
        if (isAdmin) {
            const editBtn = document.createElement('button');
            editBtn.textContent = '수정';
            editBtn.className = 'edit-btn';
            editBtn.style.marginRight = '10px';
            editBtn.addEventListener('click', () => {
                const newText = prompt(`리뷰 내용 수정:`, item.text);
                const newRating = prompt(`리뷰 별점 수정 (1~5):`, item.rating);
                
                if (newText === null && newRating === null) return;

                let updated = false;

                if (newText && newText.trim()) {
                    reviewItems[originalIndex].text = newText.trim();
                    updated = true;
                }
                
                const parsedRating = parseInt(newRating);
                if (!isNaN(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
                    reviewItems[originalIndex].rating = parsedRating;
                    updated = true;
                }

                if (updated) {
                    saveData('reviewItems', reviewItems);
                    renderReview();
                }
            });
            buttonContainer.appendChild(editBtn);
        }

        // 3. 삭제 버튼
        const delBtn = document.createElement('button');
        delBtn.textContent = '삭제';
        delBtn.className = 'delete-btn';
        delBtn.addEventListener('click', () => {
            if (isAdmin || item.nickname === localStorage.getItem('nickname')) {
                reviewItems.splice(originalIndex, 1); 
                saveData('reviewItems', reviewItems);
                renderReview();
            } else {
                alert('자신의 리뷰나 관리자만 삭제할 수 있습니다.');
            }
        });

        buttonContainer.appendChild(delBtn);
        li.appendChild(buttonContainer);
        reviewList.appendChild(li);
    });
};


// 방문자 카운터 업데이트
const updateCounter = () => {
    const today = new Date().toDateString();

    if (counterData.lastVisitDate !== today) {
        counterData.today = 0;
        counterData.lastVisitDate = today;
    }

    if (!sessionStorage.getItem('hasVisitedToday')) {
        counterData.total += 1;
        counterData.today += 1;
        sessionStorage.setItem('hasVisitedToday', 'true');
    }

    saveData('counterData', counterData);
    if (totalCounter) totalCounter.textContent = `Today: ${counterData.today} | Total: ${counterData.total}`;
};

// 로그인 UI 업데이트 (모든 버튼 가시성 관리 핵심 로직)
const updateLoginUI = () => {
    const savedNickname = localStorage.getItem('nickname');
    if (savedNickname) {
        nicknameDisplay.textContent = savedNickname;
    } else {
        nicknameDisplay.textContent = '';
    }
    
    // 1. 관리자 전용 플로팅 패널 가시성
    if (isAdmin) {
        adminPanel.classList.remove('hidden');
    } else {
        adminPanel.classList.add('hidden');
    }
    
    // 2. 홈 섹션 내 관리 버튼 가시성
    if (editContentBtn) editContentBtn.style.display = isAdmin ? 'inline-block' : 'none';
    if (editMenuBtn) editMenuBtn.style.display = isAdmin ? 'inline-block' : 'none';
    if (resetContentBtn) resetContentBtn.style.display = isAdmin ? 'inline-block' : 'none';
    if (resetMenuBtn) resetMenuBtn.style.display = isAdmin ? 'inline-block' : 'none';
    
    // 3. 게시판/리뷰 초기화 버튼 가시성
    if (resetBoardBtn) resetBoardBtn.style.display = isAdmin ? 'inline-block' : 'none';
    if (resetReviewBtn) resetReviewBtn.style.display = isAdmin ? 'inline-block' : 'none';

    renderHome();
    renderBoard(); // 수정 버튼 가시성을 위해 렌더링
    renderReview(); // 수정 버튼 가시성을 위해 렌더링
};

// 1시간 후 강제 로그아웃
const forceLoginModal = () => {
    isAdmin = false;
    localStorage.setItem('isAdmin', 'false');
    alert('1시간이 경과되어 관리자 권한이 만료되었습니다.');
    updateLoginUI();
    
    sessionStorage.removeItem('hasVisitedToday');
    
    clearTimeout(timeoutChecker); 
};

// 관리자 로그아웃
const handleLogout = () => {
    isAdmin = false;
    localStorage.setItem('isAdmin', 'false');
    alert('관리자 권한이 해제되었습니다 🚪');
    updateLoginUI();
};


// --- 관리자/일반 기능 이벤트 핸들러 ---

// 홈 콘텐츠 편집
if (editContentBtn) {
    editContentBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 편집할 수 있습니다.');
        
        const newTitle = prompt('새로운 홈 제목을 입력하세요:', homeData.title);
        if (newTitle === null) return; 
        
        const newContent = prompt('새로운 홈 내용을 입력하세요:', homeData.content);
        if (newContent === null) return; 

        homeData.title = newTitle.trim() || '홈 🏠';
        homeData.content = newContent.trim() || '☕ 카페에 오신 걸 환영합니다!';
        
        saveData('homeData', homeData);
        renderHome();
        alert('홈 콘텐츠가 업데이트되었습니다.');
    });
}

// 홈 콘텐츠 초기화
if (resetContentBtn) {
    resetContentBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 초기화할 수 있습니다.');
        if (confirm('홈 콘텐츠를 기본값으로 초기화하시겠습니까?')) {
            homeData = JSON.parse(JSON.stringify(DEFAULT_HOME_DATA)); 
            saveData('homeData', homeData);
            renderHome();
            alert('홈 콘텐츠가 초기화되었습니다.');
        }
    });
}

// 메뉴 관리
if (editMenuBtn) {
    editMenuBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 편집할 수 있습니다.');

        let menuList = menuItems.map(item => 
            `[${item.order}. ${item.name}] (표시: ${item.visible ? 'O' : 'X'})`
        ).join('\n');
        
        const action = prompt(`[메뉴 관리]\n\n현재 메뉴 목록:\n${menuList}\n\n어떤 작업을 하시겠습니까? (예: 숨김:게시판, 순서:게시판,1, 추가:새메뉴명)`, '순서:게시판,1');
        
        if (action === null) return;
        
        const [command, ...args] = action.split(':');
        const params = args[0] ? args[0].split(',').map(p => p.trim()) : [];

        if (command === '숨김' && params.length >= 1) {
            const targetName = params[0];
            const targetIndex = menuItems.findIndex(item => item.name === targetName);

            if (targetIndex !== -1) {
                menuItems[targetIndex].visible = !menuItems[targetIndex].visible;
                alert(`${targetName} 메뉴가 ${menuItems[targetIndex].visible ? '표시' : '숨김'} 처리되었습니다.`);
            } else {
                alert('해당 메뉴를 찾을 수 없습니다.');
            }

        } else if (command === '순서' && params.length >= 2) {
            const targetName = params[0];
            const newOrder = parseInt(params[1]);
            const targetItem = menuItems.find(item => item.name === targetName);
            
            if (targetItem && !isNaN(newOrder) && newOrder >= 1 && newOrder <= menuItems.length) {
                const oldOrder = targetItem.order;

                menuItems.forEach(item => {
                    if (item.name === targetName) {
                    } else if (oldOrder < newOrder && item.order > oldOrder && item.order <= newOrder) {
                        item.order -= 1; 
                    } else if (oldOrder > newOrder && item.order >= newOrder && item.order < oldOrder) {
                        item.order += 1; 
                    }
                });
                
                targetItem.order = newOrder;
                
                menuItems.sort((a, b) => a.order - b.order).forEach((item, index) => item.order = index + 1);

                alert(`${targetName} 메뉴의 순서가 ${newOrder}로 변경되었습니다.`);
            } else {
                alert('메뉴를 찾을 수 없거나 순서가 유효하지 않습니다.');
            }
        } else if (command === '추가' && params.length >= 1) {
            const newName = params[0];
            if (menuItems.some(item => item.name === newName)) {
                return alert('이미 존재하는 메뉴 이름입니다.');
            }
            
            const newPageId = newName.toLowerCase().replace(/[^a-z0-9]/g, '');
            
            menuItems.push({
                name: newName,
                page: newPageId,
                visible: true,
                order: menuItems.length + 1
            });
            
            const homeSection = document.getElementById('home');
            if (homeSection) {
                const newSection = homeSection.cloneNode(true); 
                newSection.id = newPageId;
                newSection.classList.remove('active');
                
                const h1 = newSection.querySelector('h1');
                if(h1) h1.textContent = `${newName} 페이지 📄`;
                
                const p = newSection.querySelector('p');
                if(p) p.textContent = `${newName}에 대한 내용입니다.`;
                
                const controls = newSection.querySelector('.home-controls');
                if (controls) controls.style.display = 'none';

                document.querySelector('main').appendChild(newSection);
                
                pages.push(newSection); 
            }

            alert(`${newName} 메뉴와 섹션이 추가되었습니다. (페이지 ID: ${newPageId})`);

        } else {
            return alert('잘못된 명령어입니다. 형식: [숨김:메뉴명] 또는 [순서:메뉴명,번호] 또는 [추가:새메뉴명]');
        }

        saveData('menuItems', menuItems);
        renderMenu();
        
        const activePage = document.querySelector('.page.active');
        const activePageId = activePage ? activePage.id : 'home';
        pages.forEach(p => p.classList.remove('active'));
        const activeElement = document.getElementById(activePageId);
        if (activeElement) activeElement.classList.add('active');
    });
}


// 메뉴 초기화
if (resetMenuBtn) {
    resetMenuBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 초기화할 수 있습니다.');
        if (confirm('메뉴 목록을 기본값으로 초기화하고 모든 사용자 정의 메뉴를 삭제하시겠습니까?')) {
            
            const defaultPageIds = DEFAULT_MENU_ITEMS.map(item => item.page);

            const removablePages = pages.filter(p => !defaultPageIds.includes(p.id));

            removablePages.forEach(p => p.remove());

            pages = pages.filter(p => defaultPageIds.includes(p.id));

            menuItems = JSON.parse(JSON.stringify(DEFAULT_MENU_ITEMS)); 
            saveData('menuItems', menuItems);
            renderMenu();
            renderHome(); 
            
            pages.forEach(p => p.classList.remove('active'));
            const homePage = document.getElementById('home');
            if (homePage) homePage.classList.add('active');

            alert('메뉴 목록이 초기화되었습니다.');
        }
    });
}


// 게시판 초기화
if (resetBoardBtn) {
    resetBoardBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 초기화할 수 있습니다.');
        if (confirm('게시판의 모든 글을 기본값으로 초기화하시겠습니까?')) {
            boardItems = JSON.parse(JSON.stringify(DEFAULT_BOARD_ITEMS));
            saveData('boardItems', boardItems);
            renderBoard();
            alert('게시판이 초기화되었습니다.');
        }
    });
}

// 리뷰 초기화
if (resetReviewBtn) {
    resetReviewBtn.addEventListener('click', () => {
        if (!isAdmin) return alert('관리자만 초기화할 수 있습니다.');
        if (confirm('리뷰의 모든 글을 기본값으로 초기화하시겠습니까?')) {
            reviewItems = JSON.parse(JSON.stringify(DEFAULT_REVIEW_ITEMS));
            saveData('reviewItems', reviewItems);
            renderReview();
            alert('리뷰가 초기화되었습니다.');
        }
    });
}

// 닉네임 변경 (관리자 패널)
if (changeNicknameBtn) {
    changeNicknameBtn.addEventListener('click', () => {
        if (isAdmin) {
            const newName = prompt('새 닉네임을 입력하세요:');
            if (newName) {
                localStorage.setItem('nickname', newName.trim());
                updateLoginUI();
            }
        }
    });
}

// --- 초기화 및 이벤트 리스너 ---

window.addEventListener('load', () => {
    // 갤러리 섹션과 이벤트 섹션 DOM에서 제거 (이전 요청으로 인해)
    const initialPages = document.querySelectorAll('.page');
    initialPages.forEach(p => {
        if (p.id === 'gallery' || p.id === 'event') {
            p.remove();
        }
    });
    // pages 배열을 다시 현재 DOM 상태에 맞게 갱신
    pages = Array.from(document.querySelectorAll('.page'));


    const savedNickname = localStorage.getItem('nickname');
    if (!savedNickname) {
        nicknameModal.style.display = 'flex';
    } 
    
    isAdmin = localStorage.getItem('isAdmin') === 'true'; 
    
    renderMenu(); 
    renderHome(); 
    renderBoard();
    renderReview();
    updateLoginUI();
    
    updateCounter();
    
    clearTimeout(timeoutChecker);
    timeoutChecker = setTimeout(forceLoginModal, SESSION_TIMEOUT);
});

// 닉네임 저장
saveNicknameBtn.addEventListener('click', () => {
    const name = nicknameInput.value.trim();
    if (name) {
        localStorage.setItem('nickname', name);
        nicknameModal.style.display = 'none';
        updateLoginUI();
    }
});

// 관리자 로그인 버튼 클릭
adminBtn.addEventListener('click', () => {
    adminModal.style.display = 'flex';
});

adminLoginBtn.addEventListener('click', () => {
    if (adminPassword.value === ADMIN_PASSWORD) {
        isAdmin = true;
        localStorage.setItem('isAdmin', 'true');
        alert('관리자 권한이 부여되었습니다 👑');
        adminModal.style.display = 'none';
        adminPassword.value = '';
        
        clearTimeout(timeoutChecker);
        timeoutChecker = setTimeout(forceLoginModal, SESSION_TIMEOUT);

        updateLoginUI();
    } else {
        alert('비밀번호가 틀렸습니다 ❌');
    }
});

// 관리자 탈퇴 (로그아웃)
if (adminLogoutBtn) adminLogoutBtn.addEventListener('click', handleLogout);


// 게시판 글 등록
if (boardPostBtn) {
    boardPostBtn.addEventListener('click', () => {
        const text = boardInput.value.trim();
        const nickname = localStorage.getItem('nickname') || '익명';
        
        if (text) {
            const newItem = {
                nickname: nickname,
                text: text,
                timestamp: new Date().toISOString()
            };
            
            boardItems.push(newItem); // push 대신 unshift 사용하면 최신 글이 위로 오지만, 여기서는 일관성을 위해 push 후 renderBoard에서 reverse 처리
            saveData('boardItems', boardItems);
            renderBoard();
            boardInput.value = '';
        }
    });
}

// 리뷰 작성
if (reviewSubmitBtn) {
    reviewSubmitBtn.addEventListener('click', () => {
        const text = reviewText.value.trim();
        const rating = parseInt(reviewRating.value);
        const nickname = localStorage.getItem('nickname') || '익명';
        const file = reviewImageInput.files[0];
        const MAX_SIZE_BYTES = 1024 * 1024; // 1MB

        if (!text) {
            return alert('리뷰 내용을 입력해주세요.');
        }

        if (file) {
            if (file.size > MAX_SIZE_BYTES) {
                alert('파일 크기가 1MB를 초과합니다. 1MB 이하의 파일만 첨부 가능합니다.');
                reviewImageInput.value = ''; 
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                const newItem = {
                    nickname: nickname,
                    text: text,
                    rating: rating,
                    imageURL: reader.result, 
                    timestamp: new Date().toISOString()
                };
                
                reviewItems.push(newItem);
                saveData('reviewItems', reviewItems);
                renderReview();

                reviewText.value = '';
                reviewRating.value = '5';
                reviewImageInput.value = ''; 
            };
            reader.readAsDataURL(file); 

        } else {
            const newItem = {
                nickname: nickname,
                text: text,
                rating: rating,
                imageURL: null, 
                timestamp: new Date().toISOString()
            };
            
            reviewItems.push(newItem);
            saveData('reviewItems', reviewItems);
            renderReview();

            reviewText.value = '';
            reviewRating.value = '5';
        }
    });
}


// 모달 외부 클릭시 닫기
[nicknameModal, adminModal].forEach(modal => {
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    }
});

// 로그인 및 회원가입 버튼
if (loginButton) loginButton.addEventListener('click', () => alert('로그인 기능은 아직 구현되지 않았습니다. 닉네임 설정을 이용해주세요.'));
if (registerButton) registerButton.addEventListener('click', () => alert('회원가입 기능은 아직 구현되지 않았습니다.'));