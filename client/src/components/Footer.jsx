import { BrandMark } from './Illustrations.jsx'
import { t } from '../lib/i18n.js'
import hcmusLogo from '../assets/footer/hcmus-white.png'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <p className="footer-logo">
            <BrandMark />
            <span>ClubFlow</span>
          </p>
          <p>{t('Club recruitment, from open call to final result.')}</p>
          <p>{t('ClubFlow is a student project of the course CSC13008.')}</p>
        </div>

        <div className="footer-section">
          <h2>{t('Team')}</h2>
          <ul className="footer-team">
            <li>Phạm Nhựt Anh</li>
            <li>Nguyễn Tiến Minh</li>
            <li>Nguyễn Trường Sơn</li>
          </ul>
          <a
            className="footer-link"
            href="https://github.com/NguyenTienMinh2510/clubflow-deploy"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </div>

        <div className="footer-section footer-school">
          <h2>{t('School contact details')}</h2>
          <div className="footer-school-body">
            <img className="footer-school-logo" src={hcmusLogo} alt={t('VNUHCM – University of Science')} />
            <div className="footer-school-info">
              <p className="footer-school-name">Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM</p>
              <p>227 Nguyễn Văn Cừ, Phường Chợ Quán, Thành phố Hồ Chí Minh</p>
              <div className="footer-contact-links">
                <a className="footer-link" href="tel:02862884499">
                  (028) 62884499
                </a>
                <a className="footer-link" href="mailto:info@hcmus.edu.vn">
                  info@hcmus.edu.vn
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
