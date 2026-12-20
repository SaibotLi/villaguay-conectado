const origin = 'https://infor-villaguay.com'

const starterNews = [
  ['2026-12-19', 'Policiales', 'Intervención policial por amenazas en Villaguay', 'Infor Villaguay informó que la Comisaría Segunda intervino el sábado por amenazas y daños a un móvil policial.', 'villaguay-detuvieron-a-un-hombre-tras-amenazas-detonaciones-y-danos-a-un-movil-policial'],
  ['2026-12-19', 'Policiales', 'Secuestraron una motocicleta para determinar su procedencia', 'Según el medio, la policía interceptó una moto que era trasladada a remolque en el cruce de Río Negro y Ventavoli Sur.', 'villaguay-secuestraron-una-moto-sin-documentacion-y-con-la-numeracion-del-cuadro-ilegible'],
  ['2026-12-18', 'Comunidad', 'Un veterano de Malvinas recibió su diploma de primaria', 'Luis Osvaldo Frávega terminó sus estudios primarios y recibió el diploma durante el acto de colación de la Escuela Secundaria de Jóvenes y Adultos N.º 5.', 'el-veterano-de-malvinas-luis-osvaldo-fravega-culmino-sus-estudios-primarios'],
  ['2026-12-17', 'Policiales', 'Allanamientos por un robo denunciado en un supermercado', 'Infor Villaguay informó que se realizaron dos allanamientos en la ciudad en el marco de la investigación.', 'villaguay-dos-allanamientos-por-el-robo-en-un-supermercado-y-secuestro-de-elementos-de-interes'],
  ['2026-12-17', 'Policiales', 'Recuperaron dos notebooks en Villaguay', 'La Comisaría Segunda recuperó dos computadoras que habían sido sustraídas de una vivienda de la ciudad, según informó el medio.', 'villaguay-escapo-al-ver-a-la-policia-y-abandono-una-mochila-con-dos-notebooks-robadas'],
].map(([sourceDate, category, title, summary, slug]) => ({
  sourceDate, category, title, summary, source: 'Infor Villaguay', sourceUrl: `${origin}/${slug}/`,
}))

export default starterNews
