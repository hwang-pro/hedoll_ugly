// 드롭다운 메뉴 기능
document.addEventListener('DOMContentLoaded', () => {
    // 알림 드롭다운
    const notificationBtn = document.getElementById('notification-btn');
    const notificationDropdown = document.getElementById('notification-dropdown');
    
    if (notificationBtn && notificationDropdown) {
        notificationBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notificationDropdown.classList.toggle('show');
            
            // 다른 드롭다운 닫기
            const userDropdown = document.getElementById('user-dropdown');
            if (userDropdown) {
                userDropdown.classList.remove('show');
            }
        });
    }
    
    // 관리자 프로필 드롭다운
    const userProfileBtn = document.getElementById('user-profile-btn');
    const userDropdown = document.getElementById('user-dropdown');
    
    if (userProfileBtn && userDropdown) {
        userProfileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
            
            // 다른 드롭다운 닫기
            if (notificationDropdown) {
                notificationDropdown.classList.remove('show');
            }
        });
    }
    
    // 외부 클릭 시 드롭다운 닫기
    document.addEventListener('click', (e) => {
        if (notificationDropdown && !notificationBtn.contains(e.target)) {
            notificationDropdown.classList.remove('show');
        }
        if (userDropdown && !userProfileBtn.contains(e.target)) {
            userDropdown.classList.remove('show');
        }
    });
    
    // 드롭다운 아이템 클릭 이벤트
    const dropdownItems = document.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            const text = item.textContent.trim();
            
            if (text === '로그아웃') {
                if (confirm('로그아웃 하시겠습니까?')) {
                    alert('로그아웃 되었습니다.');
                }
            } else if (text === '프로필') {
                alert('프로필 페이지로 이동합니다.');
            } else if (text === '설정') {
                alert('설정 페이지로 이동합니다.');
            }
            
            // 드롭다운 닫기
            if (notificationDropdown) {
                notificationDropdown.classList.remove('show');
            }
            if (userDropdown) {
                userDropdown.classList.remove('show');
            }
        });
    });
});

