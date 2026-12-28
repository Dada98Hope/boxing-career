/* Where fighters come from: names, home towns, and which continental belt they may fight for.
   share = how much of the world's boxing the country produces; tone = range of skin tones in BX.LOOKS.skin. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const N = {};
  const add = (name, code, region, share, tone, cities, first, last) => { N[name] = { name, code, region, share, tone, cities: cities.split(','), first: first.split(' '), last: last.split(' ') }; };

  add('United States', 'USA', 'North America', 14, [0, 11], 'Philadelphia,Detroit,Brooklyn,Las Vegas,Houston,Cleveland', 'Marcus Danny Andre Curtis Terrell Jamal Billy Leon Tyrell Darius Wesley Calvin Roy Vernon Dominic Isaiah Trent Quincy Eddie Lamar Cody Nate', 'Vance Whitlock Barlow Pike Holloway Gaines Mercer Tillman Rudd Boone Sutter Hargrove Dupree Lyles Coleman Beckett Maddox Strickland Ashby Farrow Greer Pruitt Langley Voss');
  add('Canada', 'CAN', 'North America', 2, [0, 10], 'Montreal,Toronto,Winnipeg', 'Luc Etienne Ryan Tyler Colin Gabriel Owen Travis Mathieu Kyle Bryce Simon', 'Tremblay Gagnon Fraser Lavoie McKinnon Bouchard Pelletier Sinclair Morin Drummond Leclerc Harcourt');
  add('Mexico', 'MEX', 'North America', 11, [2, 8], 'Mexico City,Tijuana,Guadalajara,Culiacan', 'Luis Rafael Hector Mateo Jorge Emilio Ramon Ignacio Cesar Arturo Ruben Gerardo Efrain Ulises Saul Humberto Abel Adrian', 'Salazar Reyes Delgado Zamora Cardenas Ibarra Montoya Olvera Quintero Rentera Solis Tapia Urrutia Valdivia Cisneros Barrera Escamilla Najera');
  add('Puerto Rico', 'PUR', 'North America', 4, [2, 9], 'San Juan,Ponce,Caguas', 'Felix Hector Angel Wilfredo Ivan Orlando Edwin Javier Nelson Alexis Efrain Tito', 'Colon Rosario Maldonado Santiago Vega Pagan Figueroa Matos Laboy Arroyo Quinones Otero');
  add('Cuba', 'CUB', 'North America', 4, [3, 11], 'Havana,Santiago de Cuba,Camaguey', 'Yordan Osmany Yasiel Lazaro Ernesto Dayron Raudel Alexei Reinier Orlis Leandro Yoel', 'Savigne Despaigne Hechavarria Carbonell Larduet Poll Zayas Betancourt Lescay Mesa Ortega Batista');
  add('Brazil', 'BRA', 'South America', 3, [1, 11], 'Sao Paulo,Salvador,Rio de Janeiro', 'Thiago Rafael Wagner Edson Caio Robson Everton Diego Adilson Bruno Luan Patrick', 'Moreira Nogueira Falcao Teixeira Barros Cardoso Pacheco Siqueira Rezende Amorim Bastos Queiroz');
  add('Argentina', 'ARG', 'South America', 4, [0, 6], 'Buenos Aires,Cordoba,Rosario', 'Nicolas Facundo Matias Lucas Sergio Marcelo Hugo Gonzalo Ezequiel Omar Fabian Brian', 'Ledesma Peralta Acosta Bustos Coria Villalba Sosa Maidana Godoy Farias Quiroga Lucero');
  add('Colombia', 'COL', 'South America', 3, [3, 11], 'Cartagena,Barranquilla,Cali', 'Jhon Yeison Oscar Edison Deiver Miguel Wilmer Breidis Elkin Fidel Jair Alberto', 'Caicedo Palomino Mosquera Valencia Hinestroza Pautt Berrio Cassiani Torreglosa Meza Salgado Angulo');
  add('United Kingdom', 'GBR', 'Europe', 9, [0, 11], 'London,Liverpool,Sheffield,Glasgow,Cardiff,Leeds', 'Tommy Callum Jamie Lewis Dean Craig Reece Nathan Alfie Harry Conrad Ellis Declan Rhys Scott Gavin Kieran Leighton', 'Doyle Pickering Hartley Shaw Barnsley Cartwright Ogden Thorne Rowntree Pemberton Ridley Ackroyd Hollis Tranter Birch Osborne Wainwright Kerr');
  add('Ireland', 'IRL', 'Europe', 3, [0, 3], 'Dublin,Belfast,Cork', 'Sean Conor Padraig Eamon Cian Brendan Liam Oisin Declan Ruairi Niall Fergal', 'Quinn Rourke Gallagher Kavanagh Tierney Maguire Brannigan Cullen Heffernan Lacey Mulcahy Devlin');
  add('Germany', 'GER', 'Europe', 3, [0, 7], 'Berlin,Hamburg,Cologne', 'Jonas Felix Leon Maximilian Lukas Sven Dennis Timo Emre Robin Marco Anton', 'Brandt Kessler Vogel Reinhardt Falk Lorenz Kruger Winkler Yilmaz Seidel Hartmann Albrecht');
  add('France', 'FRA', 'Europe', 3, [0, 11], 'Paris,Marseille,Lyon', 'Julien Karim Mehdi Antoine Souleymane Hugo Christophe Yanis Romain Bilal Cedric Kevin', 'Lefevre Diarra Marchand Benali Rousseau Camara Girard Traore Fontaine Mercier Belkacem Chevalier');
  add('Italy', 'ITA', 'Europe', 2, [0, 5], 'Rome,Naples,Milan', 'Nico Emanuele Salvatore Fabio Luca Giovanni Dario Michele Angelo Vincenzo', 'Castellano Moretti Ferrante Russo Bellini Caruso Galli Marchetti Santoro Vitale');
  add('Spain', 'ESP', 'Europe', 2, [0, 6], 'Madrid,Barcelona,Seville', 'Sergio Ivan Javier Alvaro Ruben Jon Kiko Samuel Aitor Victor', 'Navarro Iglesias Lozano Ferrer Campos Gimeno Pascual Moya Aguirre Roldan');
  add('Poland', 'POL', 'Europe', 3, [0, 3], 'Warsaw,Krakow,Gdansk', 'Krzysztof Tomasz Mateusz Adam Pawel Damian Kamil Marcin Lukasz Dariusz', 'Kowal Wrona Zielinski Nowicki Baran Sikora Wilk Jankowski Lis Maciejewski');
  add('Ukraine', 'UKR', 'Europe', 4, [0, 3], 'Kyiv,Kharkiv,Odesa', 'Viktor Taras Andriy Denys Oleh Maksym Serhiy Artem Bohdan Yuriy Roman Ihor', 'Kovacs Petrenko Bondar Shevchuk Lysenko Tkach Melnyk Kravets Hrytsenko Savchuk Doroshenko Vynnyk');
  add('Kazakhstan', 'KAZ', 'Asia-Pacific', 3, [1, 5], 'Almaty,Astana,Karaganda', 'Daniyar Yerlan Nurlan Bekzat Serik Aidos Kanat Timur Ruslan Zhanibek', 'Akhmetov Sultanov Ospanov Zhaksybekov Tulegenov Baimukhan Kassymov Abenov Seitkali Iskakov');
  add('Japan', 'JPN', 'Asia-Pacific', 7, [0, 4], 'Tokyo,Osaka,Yokohama', 'Kenji Takeshi Hiroto Ryota Shun Daigo Kazuki Masato Yuki Sho Tetsuya Kosei', 'Tanaka Kuroda Mizuno Hayashi Ishii Onodera Shimizu Nishida Fujimoto Arakawa Sugiyama Kawamura');
  add('Philippines', 'PHI', 'Asia-Pacific', 5, [2, 7], 'Manila,Cebu City,General Santos', 'Jerwin Rey Dodong Arnel Jhack Romero Eden Marlon Joven Rodel Vic Alvin', 'Magsaysay Dela-Cruz Villanueva Bautista Apolinario Tabanao Cataluna Gabales Maratas Sumilang Pascua Dacquel');
  add('Thailand', 'THA', 'Asia-Pacific', 4, [2, 7], 'Bangkok,Chiang Mai,Khon Kaen', 'Somchai Anan Krit Niran Prasert Wanchai Decha Surat Kiet Thongchai', 'Srisawat Chaiyo Boonmee Rattana Saetang Phromma Wongsa Kaewmanee Thongdee Suksai');
  add('Australia', 'AUS', 'Asia-Pacific', 3, [0, 9], 'Sydney,Melbourne,Brisbane', 'Jarrod Lachlan Brock Tim Dale Mitch Liam Blake Joel Shane', 'Hanrahan Whelan Paterson Cutler Tuiasosopo Mundine-Clark Dwyer Hodge Leota Rafter');
  add('South Korea', 'KOR', 'Asia-Pacific', 3, [0, 4], 'Seoul,Busan,Incheon', 'Min-jun Sung-ho Jae-won Dong-hyun Hyun-woo Tae-yang Ki-soo Joon-ho', 'Kim Park Choi Jung Kang Yoon Seo Hwang');
  add('Ghana', 'GHA', 'Africa', 3, [8, 11], 'Accra,Kumasi', 'Kofi Kwame Emmanuel Isaac Yaw Joseph Richard Abraham Prince Samuel', 'Mensah Amari Quartey-Boye Lamptey Tetteh Addo Okine Nartey Allotey Laryea');
  add('Nigeria', 'NGR', 'Africa', 4, [8, 11], 'Lagos,Abuja,Ibadan', 'Samir Chidi Tunde Emeka Efe Segun Ikenna Obinna Dare Uche Femi Kunle', 'Okafor Adeyemi Balogun Eze Onyeka Afolabi Nwosu Ogunleye Ibekwe Danjuma Bassey Olawale');
  add('South Africa', 'RSA', 'Africa', 4, [1, 11], 'Johannesburg,East London,Cape Town', 'Sipho Themba Lwazi Zolani Pieter Deon Mzwandile Thabo Kevin Bongani', 'Mbeki Dlamini Khumalo Ndongeni Botha Mabuza Nkosi Van-Wyk Mthalane-Zulu Sithole');
  add('Morocco', 'MAR', 'Africa', 2, [3, 8], 'Casablanca,Rabat', 'Tariq Omar Youssef Hamza Rachid Khalid Anass Zakaria', 'Haddad Bennani El-Amrani Ziani Tahiri Lahlou Chraibi Mansouri');

  BX.NATIONS = N;
  BX.REGIONS = [...new Set(Object.values(N).map((n) => n.region))];
})(globalThis);
