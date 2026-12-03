import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeUser } from '../controllers/authController.js';
import { validateProfilePhoto } from '../utils/profilePhoto.js';

test('profile photo accepts matching JPEG, PNG, and WebP signatures', () => {
  assert.equal(validateProfilePhoto(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg'), true);
  assert.equal(
    validateProfilePhoto(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png'),
    true
  );
  assert.equal(validateProfilePhoto(Buffer.from('RIFF0000WEBP'), 'image/webp'), true);
});

test('profile photo rejects mismatched, truncated, and unsupported images', () => {
  assert.equal(validateProfilePhoto(Buffer.from('not an image'), 'image/png'), false);
  assert.equal(validateProfilePhoto(Buffer.from([0xff, 0xd8]), 'image/jpeg'), false);
  assert.equal(validateProfilePhoto(Buffer.from('GIF89a'), 'image/gif'), false);
});

test('authenticated user responses preserve the uploaded photo over the Google avatar', () => {
  const user = sanitizeUser({
    _id: 'member-id',
    name: 'Taylor Teammate',
    email: 'taylor@example.test',
    role: 'member',
    post: 'Unassigned',
    photo: 'https://google.example/avatar.png',
    profilePhotoToken: 'uploaded-photo-token',
  });

  assert.equal(user.photo, '/api/profile/photos/uploaded-photo-token');
});
