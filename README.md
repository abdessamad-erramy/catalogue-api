# Catalogue Produits API

Node.js + Express + MongoDB (Mongoose). Parts 2 and 3 of the practical work.

## Install

    npm install
    cp .env.example .env

Fill .env with your own values (MONGO_URI, MONGO_URI_TEST, JWT_SECRET, JWT_EXPIRES, CLIENT_URL).

## Run

    npm run dev

## Seed (50 users, 100 products, 300 reviews, 200 orders)

    npm run seed

Admin account: admin@test.com / Admin1234

## Tests

    npm run test
    npm run coverage

Tests use MONGO_URI_TEST, a different database.

## Replica set (needed for transactions)

MongoDB Atlas is already a replica set. For a local MongoDB:

    docker run -d -p 27017:27017 --name mongo mongo:8 --replSet rs0
    docker exec -it mongo mongosh --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})"

## Other scripts

    npm run benchmark
    npm run nplus1
    npm run bcrypt-time
    npm run injection-demo
    npm run check-privileges

## Backup and restore

    mongodump --uri="YOUR_MONGO_URI" --db=catalogue --out=backup
    mongorestore --uri="YOUR_MONGO_URI" --db=catalogue backup/catalogue

## Encrypted connection (TLS)

A mongodb+srv:// URI uses TLS by default. Never use a connection string without TLS on a public network.

## Secret rotation

- JWT_SECRET: generate a new one with
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  then restart the API. Old tokens stop working.
- Database password: change it in Atlas (Database Access, Edit Password), then update MONGO_URI and MONGO_URI_TEST in .env.
- The application user only has readWrite on catalogue, catalogue_test and catalogue_bench (least privilege).