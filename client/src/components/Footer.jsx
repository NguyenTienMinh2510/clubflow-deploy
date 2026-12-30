import { t } from '../lib/i18n.js'
import hcmusLogo from '../assets/footer/hcmus-white.png'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-school">
          <img className="footer-school-logo" src={hcmusLogo} alt={t('VNUHCM – University of Science')} />
          <div>
            <h2>Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM</h2>
            <p>227 Nguyễn Văn Cừ, Phường Chợ Quán, Thành phố Hồ Chí Minh</p>
          </div>
        </div>

        <div>
          <h2>{t('Team')}</h2>
          <ul className="footer-team">
            <li>Phạm Nhựt Anh</li>
            <li>Nguyễn Tiến Minh</li>
            <li>Nguyễn Trường Sơn</li>
          </ul>
        </div>

        <div>
          <div className="footer-links">
            <a href="tel:02862884499">(028) 62884499</a>
            <a href="mailto:info@hcmus.edu.vn">info@hcmus.edu.vn</a>
            <a href="https://github.com/NguyenTienMinh2510/clubflow-deploy" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
          <p>{t('Student project, course CSC13008.')}</p>
        </div>
      </div>
    </footer>
  )
}
