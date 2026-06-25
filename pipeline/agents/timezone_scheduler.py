#!/usr/bin/env python3
"""
时区调度器 — 确保邮件在客户当地时间 8:00-10:00 或 16:00-18:00 送达

Country → Timezone → Business hours check
"""
from datetime import datetime
from zoneinfo import ZoneInfo
import json

# Country → IANA timezone mapping (primary business timezone)
COUNTRY_TZ = {
    'US': 'America/New_York',       # Eastern (covers most business)
    'United States': 'America/New_York',
    'UK': 'Europe/London',
    'Germany': 'Europe/Berlin',
    'France': 'Europe/Paris',
    'Italy': 'Europe/Rome',
    'Spain': 'Europe/Madrid',
    'Netherlands': 'Europe/Amsterdam',
    'Belgium': 'Europe/Brussels',
    'Sweden': 'Europe/Stockholm',
    'Norway': 'Europe/Oslo',
    'Denmark': 'Europe/Copenhagen',
    'Finland': 'Europe/Helsinki',
    'Poland': 'Europe/Warsaw',
    'Czech': 'Europe/Prague',
    'Austria': 'Europe/Vienna',
    'Switzerland': 'Europe/Zurich',
    'Australia': 'Australia/Sydney',
    'New Zealand': 'Pacific/Auckland',
    'Canada': 'America/Toronto',
    'Mexico': 'America/Mexico_City',
    'Brazil': 'America/Sao_Paulo',
    'UAE': 'Asia/Dubai',
    'Saudi Arabia': 'Asia/Riyadh',
    'Qatar': 'Asia/Qatar',
    'Kuwait': 'Asia/Kuwait',
    'South Africa': 'Africa/Johannesburg',
    'Nigeria': 'Africa/Lagos',
    'Kenya': 'Africa/Nairobi',
    'India': 'Asia/Kolkata',
    'Pakistan': 'Asia/Karachi',
    'Singapore': 'Asia/Singapore',
    'Japan': 'Asia/Tokyo',
    'Korea': 'Asia/Seoul',
    'China': 'Asia/Shanghai',
    'Turkey': 'Europe/Istanbul',
    'Southeast Asia': 'Asia/Bangkok',
    'Vietnam': 'Asia/Ho_Chi_Minh',
    'Thailand': 'Asia/Bangkok',
    'Indonesia': 'Asia/Jakarta',
}

# Best sending windows (local time)
SEND_WINDOWS = [
    (8, 0, 10, 0),    # 8:00-10:00 AM — morning inbox check
    (16, 0, 18, 0),   # 4:00-6:00 PM — end-of-day review
]

def get_timezone(country):
    """Get IANA timezone for a country. Falls back to UTC."""
    return COUNTRY_TZ.get(country, 'UTC')

def get_local_time(country):
    """Get current local time in the given country."""
    tz_name = get_timezone(country)
    tz = ZoneInfo(tz_name)
    return datetime.now(tz)

def is_business_hours(country):
    """Check if it's currently business hours in the given country."""
    now = get_local_time(country)
    hour = now.hour
    minute = now.minute
    
    for start_h, start_m, end_h, end_m in SEND_WINDOWS:
        if (start_h < hour < end_h) or \
           (hour == start_h and minute >= start_m) or \
           (hour == end_h and minute <= end_m):
            return True
    return False

def minutes_until_next_window(country):
    """How many minutes until the next sending window opens in this country."""
    now = get_local_time(country)
    current_minutes = now.hour * 60 + now.minute
    
    windows_minutes = []
    for start_h, start_m, _, _ in SEND_WINDOWS:
        windows_minutes.append(start_h * 60 + start_m)
    windows_minutes.sort()
    
    for wm in windows_minutes:
        if wm > current_minutes:
            return wm - current_minutes
    
    # All windows passed today, return minutes until first window tomorrow
    return (24 * 60 - current_minutes) + windows_minutes[0]

def get_best_send_time(country):
    """Get the best immediate or upcoming send time description."""
    now = get_local_time(country)
    tz_name = get_timezone(country)
    
    if is_business_hours(country):
        return {
            'can_send_now': True,
            'local_time': now.strftime('%H:%M'),
            'local_day': now.strftime('%A'),
            'timezone': tz_name
        }
    else:
        wait_min = minutes_until_next_window(country)
        wait_hours = wait_min // 60
        wait_mins = wait_min % 60
        return {
            'can_send_now': False,
            'local_time': now.strftime('%H:%M'),
            'local_day': now.strftime('%A'),
            'timezone': tz_name,
            'minutes_to_next': wait_min,
            'wait': f'{wait_hours}h {wait_mins}m',
            'next_window': f'in {wait_hours}h {wait_mins}m'
        }

def batch_by_timezone(leads):
    """Group leads by their best send time, return those that can be sent now."""
    ready = []
    delayed = []
    
    for lead in leads:
        country = lead.get('country', 'US')
        status = get_best_send_time(country)
        lead['_tz'] = status
        
        if status['can_send_now']:
            ready.append(lead)
        else:
            delayed.append(lead)
    
    return ready, delayed

def format_schedule_report(ready, delayed):
    """Generate a human-readable schedule report."""
    lines = ["## 📅 时区发送调度", ""]
    
    if ready:
        lines.append(f"### 🟢 当前可发送 ({len(ready)} 封)")
        for l in ready:
            tz = l.get('_tz', {})
            lines.append(f"- {l.get('company','?')} ({l.get('country','?')}) — 当地时间 {tz.get('local_time','?')} {tz.get('local_day','?')}")
        lines.append("")
    
    if delayed:
        lines.append(f"### 🟡 等待时区窗口 ({len(delayed)} 封)")
        for l in delayed:
            tz = l.get('_tz', {})
            lines.append(f"- {l.get('company','?')} ({l.get('country','?')}) — {tz.get('next_window','?')} ({tz.get('timezone','?')})")
    
    return "\n".join(lines)

# ── GOAL ──
GOAL = """
Goal: 确保每封邮件在客户当地时间 8:00-10:00 或 16:00-18:00 发送
输入: 客户国家 → IANA 时区 → 当前当地时间
输出: 可立即发送列表 + 需延迟发送列表
策略: 不要在客户睡觉时发邮件——要么立刻发（在窗口内），要么排队等
"""
