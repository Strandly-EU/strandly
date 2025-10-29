# 🔒 Security Checklist

## ⚠️ Immediate Actions Required

### 1. Change Directus Admin Password

**Current**: `p@55word`  
**Action**: Change to a strong, unique password

**Steps:**
1. Login to Directus admin: https://api.strandlyeu.com/admin
2. Settings → Admin Users
3. Change password to a strong password (min 16 characters, mixed case, numbers, symbols)
4. Update `DIRECTUS_ADMIN_PASSWORD` in your server environment variables

### 2. Enable Secure Cookies

Update Directus server environment:

```env
REFRESH_TOKEN_COOKIE_SECURE=true
SESSION_COOKIE_SECURE=true
```

### 3. Enable Database SSL

```env
DB_SSL=true
DB_SSL__REJECT_UNAUTHORIZED=true
```

### 4. Restrict CORS Origins (Production)

Remove localhost from CORS origins for production:

```env
CORS_ORIGIN=https://app.strandlyeu.com,https://www.strandlyeu.com,https://api.strandlyeu.com
```

### 5. Enable Rate Limiting

```env
RATE_LIMITER_ENABLED=true
```

## 🔐 Secrets Management

### ✅ Current Security Status

| Secret | Status | Action |
|--------|--------|--------|
| Clerk Publishable Key | ✅ Safe (meant for frontend) | None |
| Clerk Secret Key | ⚠️ Keep secure | Backend only |
| Clerk Webhook Secret | ⚠️ Keep secure | Backend only |
| Directus Admin Password | ❌ Weak password | **CHANGE IMMEDIATELY** |
| Directus Token | ✅ Static token (OK) | None |
| Database Password | ⚠️ Keep secure | Backend only |
| S3 Credentials | ⚠️ Keep secure | Backend only |

## 🛡️ Security Recommendations

### High Priority

1. **✅ Change admin password** - Current password is weak
2. **✅ Enable secure cookies** - Prevents cookie theft
3. **✅ Enable database SSL** - Encrypts database connections
4. **✅ Restrict CORS** - Remove localhost from production

### Medium Priority

1. **✅ Enable rate limiting** - Prevents abuse
2. **✅ Rotate secrets regularly** - Every 90 days
3. **✅ Use environment-specific values** - Different for dev/staging/prod
4. **✅ Monitor access logs** - Track suspicious activity

### Low Priority

1. **✅ Use HTTPS everywhere** - Already configured
2. **✅ Secure headers** - Already in `sliplane.json`
3. **✅ Regular security audits** - Quarterly reviews

## 📋 Pre-Deployment Security Check

- [ ] Admin password changed to strong password
- [ ] Secure cookies enabled (`SECURE=true`)
- [ ] Database SSL enabled
- [ ] CORS restricted to production domains
- [ ] Rate limiting enabled
- [ ] All secrets in environment variables (not code)
- [ ] No secrets committed to Git
- [ ] Backup strategy in place
- [ ] Monitoring/logging configured

## 🔍 Post-Deployment Verification

1. **Test authentication** - Sign up, sign in, password reset
2. **Check console logs** - No errors or warnings
3. **Verify HTTPS** - All traffic over SSL
4. **Check cookies** - Secure flag set
5. **Test CORS** - Only allowed origins can access
6. **Monitor rate limits** - No false positives

---

**Priority**: Change admin password immediately! 🔴

