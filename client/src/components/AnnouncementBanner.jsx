import React, { useState, useEffect } from 'react';
import api from '../services/api';

const AnnouncementBanner = () => {
    const [announcement, setAnnouncement] = useState(null);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        const fetchAnnouncement = async () => {
            try {
                const res = await api.get('/content/announcement');
                if (res.data?.is_active && res.data?.text) {
                    setAnnouncement(res.data);
                }
            } catch (e) {
                // silently fail
            }
        };
        fetchAnnouncement();
    }, []);

    if (!announcement || !announcement.is_active || !announcement.text || dismissed) return null;

    return (
        <>
            <style>{`
                @keyframes marquee {
                    0% { transform: translateX(100%); }
                    100% { transform: translateX(-100%); }
                }
                .announcement-banner {
                    background: #000;
                    overflow: hidden;
                    white-space: nowrap;
                    position: relative;
                    z-index: 50;
                }
                .announcement-text {
                    display: inline-block;
                    padding: 10px 0;
                    animation: marquee 20s linear infinite;
                    color: #fff;
                    font-size: 14px;
                    font-weight: 500;
                    letter-spacing: 0.3px;
                }
                .announcement-text:hover {
                    animation-play-state: paused;
                }
                .announcement-close {
                    position: absolute;
                    right: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    background: rgba(255,255,255,0.15);
                    border: none;
                    color: #fff;
                    cursor: pointer;
                    width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 12px;
                    transition: background 0.2s;
                    z-index: 51;
                }
                .announcement-close:hover {
                    background: rgba(255,255,255,0.3);
                }
            `}</style>
            <div className="announcement-banner">
                <span className="announcement-text">
                    📢 {announcement.text} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 📢 {announcement.text} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                </span>
                <button className="announcement-close" onClick={() => setDismissed(true)} title="Fermer">✕</button>
            </div>
        </>
    );
};

export default AnnouncementBanner;
