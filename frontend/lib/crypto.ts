import nacl from 'tweetnacl';

/**
 * Encodes a string to a Uint8Array
 */
export const encodeText = (text: string): Uint8Array => {
  return new TextEncoder().encode(text);
};

/**
 * Decodes a Uint8Array to a string
 */
export const decodeText = (data: Uint8Array): string => {
  return new TextDecoder().decode(data);
};

/**
 * Converts a Uint8Array to a Base64 string
 */
export const toBase64 = (data: Uint8Array): string => {
  return btoa(String.fromCharCode.apply(null, Array.from(data)));
};

/**
 * Converts a Base64 string to a Uint8Array
 */
export const fromBase64 = (base64: string): Uint8Array => {
  return new Uint8Array(atob(base64).split("").map(c => c.charCodeAt(0)));
};

/**
 * Generates a new Curve25519 keypair
 */
export const generateKeyPair = () => {
  return nacl.box.keyPair();
};

/**
 * Encrypts a message for a recipient
 * @param message The plaintext message
 * @param recipientPubKey The recipient's public key (Base64)
 * @param mySecretKey My secret key (Uint8Array)
 * @returns { nonce: string, ciphertext: string } (both Base64)
 */
export const encryptMessage = (
  message: string,
  recipientPubKey: string,
  mySecretKey: Uint8Array
) => {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const messageUint8 = encodeText(message);
  const recipientPubKeyUint8 = fromBase64(recipientPubKey);

  const ciphertext = nacl.box(
    messageUint8,
    nonce,
    recipientPubKeyUint8,
    mySecretKey
  );

  return {
    nonce: toBase64(nonce),
    ciphertext: toBase64(ciphertext),
  };
};

/**
 * Decrypted a message from a sender
 * @param nonce Base64 encoded nonce
 * @param ciphertext Base64 encoded ciphertext
 * @param senderPubKey Base64 encoded sender's public key
 * @param mySecretKey Uint8Array my secret key
 * @returns The decrypted plaintext or null if decryption fails
 */
export const decryptMessage = (
  nonce: string,
  ciphertext: string,
  senderPubKey: string,
  mySecretKey: Uint8Array
): string | null => {
  try {
    const nonceUint8 = fromBase64(nonce);
    const ciphertextUint8 = fromBase64(ciphertext);
    const senderPubKeyUint8 = fromBase64(senderPubKey);

    const decrypted = nacl.box.open(
      ciphertextUint8,
      nonceUint8,
      senderPubKeyUint8,
      mySecretKey
    );

    if (!decrypted) {
      return null;
    }

    return decodeText(decrypted);
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};
