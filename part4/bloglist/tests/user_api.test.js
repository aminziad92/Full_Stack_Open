const { test, after, beforeEach, describe } = require('node:test')
const assert = require('node:assert')
const mongoose = require('mongoose')
const supertest = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../app')
const User = require('../models/user')
const helper = require('./test_helper')

const api = supertest(app)

describe('when there is initially one user in db', () => {
  beforeEach(async () => {
    await User.init()
    await User.deleteMany({})
    const passwordHash = await bcrypt.hash('sekret', 10)
    await new User({ username: 'root', passwordHash }).save()
  })

  test('creation succeeds with a fresh username', async () => {
    const usersAtStart = await helper.usersInDb()

    await api
      .post('/api/users')
      .send({ username: 'amin', name: 'Amin', password: 'secret123' })
      .expect(201)

    const usersAtEnd = await helper.usersInDb()
    assert.strictEqual(usersAtEnd.length, usersAtStart.length + 1)
  })

  test('fails with 400 if username is taken', async () => {
    const result = await api
      .post('/api/users')
      .send({ username: 'root', name: 'Again', password: 'secret123' })
      .expect(400)

    assert.ok(result.body.error.includes('unique'))
  })

  test('fails with 400 if username is too short', async () => {
    await api
      .post('/api/users')
      .send({ username: 'ab', name: 'Short', password: 'secret123' })
      .expect(400)
  })

  test('fails with 400 if password is too short', async () => {
    const result = await api
      .post('/api/users')
      .send({ username: 'newuser', name: 'Short pw', password: 'pw' })
      .expect(400)

    assert.ok(result.body.error.includes('password'))
  })
})

after(async () => {
  await mongoose.connection.close()
})