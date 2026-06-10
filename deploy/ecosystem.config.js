// deploy/ecosystem.config.js
// PM2 process manager configuration for production
// Usage: pm2 start ecosystem.config.js --env production

module.exports = {
  apps: [
    {
      // ─── Application ───────────────────────────────────────────────────────
      name: 'luna-brew-api',
      script: 'dist/main.js',
      cwd: '/var/www/lunabrew',

      // ─── Cluster Mode ──────────────────────────────────────────────────────
      // 'max' uses all available CPU cores
      instances: 'max',
      exec_mode: 'cluster',

      // ─── Environment ───────────────────────────────────────────────────────
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },

      // ─── Logging ───────────────────────────────────────────────────────────
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: '/var/log/pm2/luna-brew-error.log',
      out_file: '/var/log/pm2/luna-brew-out.log',
      merge_logs: true,
      log_type: 'json',

      // ─── Restart Policy ────────────────────────────────────────────────────
      // Restart if memory exceeds 512MB
      max_memory_restart: '512M',
      // Restart delay after crash
      restart_delay: 5000,
      // Max restarts in 15 minutes before giving up
      max_restarts: 10,
      min_uptime: '30s',

      // ─── Graceful Shutdown ─────────────────────────────────────────────────
      // Send SIGINT, wait 10s, then SIGKILL
      kill_timeout: 10000,
      wait_ready: true,
      listen_timeout: 15000,

      // ─── Monitoring ────────────────────────────────────────────────────────
      // Enable PM2+ monitoring (optional — requires pm2 link)
      pmx: true,

      // ─── Watch (disabled in production) ────────────────────────────────────
      watch: false,
      ignore_watch: ['node_modules', 'uploads', 'logs', '*.log'],

      // ─── Node.js flags ─────────────────────────────────────────────────────
      node_args: '--max-old-space-size=512',
    },
  ],

  // ─── Deployment configuration ─────────────────────────────────────────────
  deploy: {
    production: {
      user: 'deploy',
      host: 'api.lunabrew.uz',
      ref: 'origin/main',
      repo: 'git@github.com:YOUR_ORG/lunabrew-api.git',
      path: '/var/www/lunabrew',
      'pre-deploy-local': '',
      'post-deploy':
        'npm ci --omit=dev && npx prisma migrate deploy && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': '',
      'ssh-options': 'StrictHostKeyChecking=no',
    },
  },
};
