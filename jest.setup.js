/**
 * Jest setup — mocks for React Native Firebase, AsyncStorage, and logger
 */

// ============================================================================
// Mock: @react-native-firebase/firestore
// ============================================================================
const mockDocSnapshot = {
  exists: jest.fn(() => true),
  data: jest.fn(() => ({})),
  id: 'mock-doc-id',
};

const mockDocRef = {
  get: jest.fn().mockResolvedValue(mockDocSnapshot),
  set: jest.fn().mockResolvedValue(undefined),
  update: jest.fn().mockResolvedValue(undefined),
  delete: jest.fn().mockResolvedValue(undefined),
  collection: jest.fn(),
};

const mockQuerySnapshot = {
  docs: [],
  empty: true,
  size: 0,
  forEach: jest.fn(),
};

const mockCollectionRef = {
  doc: jest.fn(() => mockDocRef),
  add: jest.fn().mockResolvedValue({ id: 'mock-id' }),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  get: jest.fn().mockResolvedValue(mockQuerySnapshot),
};

// Make chainable
mockCollectionRef.where.mockReturnValue(mockCollectionRef);
mockCollectionRef.orderBy.mockReturnValue(mockCollectionRef);
mockCollectionRef.limit.mockReturnValue(mockCollectionRef);
mockDocRef.collection.mockReturnValue(mockCollectionRef);

const mockFirestore = jest.fn(() => ({
  collection: jest.fn(() => mockCollectionRef),
}));

mockFirestore.FieldValue = {
  increment: jest.fn((n) => ({ _type: 'increment', _value: n })),
  arrayUnion: jest.fn((...args) => ({ _type: 'arrayUnion', _values: args })),
  arrayRemove: jest.fn((...args) => ({ _type: 'arrayRemove', _values: args })),
  serverTimestamp: jest.fn(() => ({ _type: 'serverTimestamp' })),
};

jest.mock('@react-native-firebase/firestore', () => {
  const fn = mockFirestore;
  fn.FieldValue = mockFirestore.FieldValue;
  fn.__esModule = true;
  fn.default = fn;
  return fn;
});

// ============================================================================
// Mock: @react-native-firebase/auth
// ============================================================================
jest.mock('@react-native-firebase/auth', () => {
  const fn = jest.fn(() => ({
    currentUser: { uid: 'test-user-123', email: 'test@test.com' },
    onAuthStateChanged: jest.fn(),
  }));
  fn.__esModule = true;
  fn.default = fn;
  return fn;
});

// ============================================================================
// Mock: @react-native-async-storage/async-storage
// ============================================================================
const mockAsyncStorage = {
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
  clear: jest.fn().mockResolvedValue(undefined),
  getAllKeys: jest.fn().mockResolvedValue([]),
  multiGet: jest.fn().mockResolvedValue([]),
  multiSet: jest.fn().mockResolvedValue(undefined),
};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: mockAsyncStorage,
}));

// ============================================================================
// Mock: logger (suppress all output in tests)
// ============================================================================
jest.mock('./app/utils/logger', () => ({
  __esModule: true,
  default: {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  },
  logger: {
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  },
}));

// ============================================================================
// Export mocks for test files to access and configure
// ============================================================================
global.__mocks = {
  firestore: mockFirestore,
  docRef: mockDocRef,
  docSnapshot: mockDocSnapshot,
  collectionRef: mockCollectionRef,
  querySnapshot: mockQuerySnapshot,
  asyncStorage: mockAsyncStorage,
};
