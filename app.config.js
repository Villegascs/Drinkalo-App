module.exports = ({ config }) => {
  if (process.env.DRINKALO_SITE !== '1') return config;
  return {
    ...config,
    plugins: config.plugins.map(item => item === 'expo-router'
      ? ['expo-router', { root: './src/portals' }] : item),
  };
};
