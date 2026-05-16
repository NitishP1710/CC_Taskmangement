## EC2 Single VM Deployment

This setup deploys both the React frontend and Node/Express backend on one Ubuntu EC2 instance, while MongoDB stays in MongoDB Atlas.

### 1. Launch the EC2 instance

- Use Ubuntu 22.04 or newer.
- Open inbound ports `22`, `80`, and `443` in the security group.
- Give the instance a public IP or Elastic IP.

### 2. Prepare the server

SSH into the instance and install the runtime tools:

```bash
sudo apt update
sudo apt install -y nginx git curl
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

### 3. Clone the app

```bash
sudo mkdir -p /var/www
cd /var/www
sudo git clone <your-repo-url> taskflow
sudo chown -R $USER:$USER /var/www/taskflow
cd /var/www/taskflow
```

### 4. Configure environment variables

Backend `backend/.env`:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
CORS_ORIGIN=http://your-ec2-public-ip-or-domain
```

Frontend `frontend/.env`:

```env
VITE_API_URL=/api
```

If you use a domain name, replace `your-ec2-public-ip-or-domain` with that domain.

### 5. Install dependencies and build the frontend

```bash
cd /var/www/taskflow/backend
npm install

cd /var/www/taskflow/frontend
npm install
npm run build
```

The frontend build output is created in `frontend/dist`.

### 6. Start the backend with PM2

```bash
cd /var/www/taskflow/backend
pm2 start src/server.js --name taskflow-backend
pm2 save
pm2 startup
```

### 7. Configure Nginx
````
sudo nano /etc/nginx/sites-available/student-record
````

```nginx
server {
	listen 80;
	server_name _;

	root /var/www/taskflow/frontend/dist;
	index index.html;

	location /api/ {
		proxy_pass http://127.0.0.1:5000/;
		proxy_http_version 1.1;
		proxy_set_header Upgrade $http_upgrade;
		proxy_set_header Connection 'upgrade';
		proxy_set_header Host $host;
		proxy_cache_bypass $http_upgrade;
	}

	location / {
		try_files $uri $uri/ /index.html;
	}
}
```

Enable the site and reload Nginx:
```
sudo chmod o+x /home/ubuntu
sudo chmod -R 755 /home/ubuntu/CC_Blog_application
```
```bash
sudo ln -s /etc/nginx/sites-available/taskflow /etc/nginx/sites-enabled/taskflow
sudo nginx -t
sudo systemctl reload nginx
```

### 8. MongoDB Atlas access

- Add the EC2 instance public IP to the Atlas network access list.
- If the EC2 IP changes, update the allowlist or use an Elastic IP.

### 9. Verify

- Open `http://your-ec2-public-ip-or-domain`
- Check the backend health endpoint at `http://your-ec2-public-ip-or-domain/health`
- Confirm tasks can be created, updated, and deleted.

### Optional SSL

After the site works over HTTP, add HTTPS with Certbot and a domain name.
