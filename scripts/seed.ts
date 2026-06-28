import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('123456', 10);

  console.log('🧹 Limpando dados antigos do banco de dados (preservando caniato@outlook.com)...');

  // Recupera o usuário principal se existir
  let mainUser = await prisma.user.findUnique({
    where: { email: 'caniato@outlook.com' }
  });

  // Limpa todas as tabelas dependentes em ordem correta de chaves estrangeiras
  await prisma.matchEvent.deleteMany({});
  await prisma.matchPlayer.deleteMany({});
  await prisma.teamMember.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.match.deleteMany({});
  await prisma.team.deleteMany({});
  await prisma.venue.deleteMany({});

  if (mainUser) {
    // Remove todos os outros usuários menos o principal
    await prisma.user.deleteMany({
      where: {
        id: { not: mainUser.id }
      }
    });

    // Atualiza o principal para dados realistas e limpos
    mainUser = await prisma.user.update({
      where: { id: mainUser.id },
      data: {
        name: 'Guilherme Caniato',
        position: 'Meio-campo',
        goals: 18,
        assists: 12,
        matchesPlayed: 25,
        image: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Guilherme'
      }
    });
    console.log('✅ Usuário Guilherme Caniato (caniato@outlook.com) atualizado com sucesso!');
  } else {
    // Caso não exista por algum motivo, cria
    mainUser = await prisma.user.create({
      data: {
        name: 'Guilherme Caniato',
        email: 'caniato@outlook.com',
        password,
        role: 'ADMIN',
        position: 'Meio-campo',
        goals: 18,
        assists: 12,
        matchesPlayed: 25,
        image: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Guilherme'
      }
    });
    console.log('✅ Usuário Guilherme Caniato (caniato@outlook.com) criado do zero!');
  }

  // 1. Cadastrar 14 novos jogadores fake (nomes de pessoas reais)
  console.log('👥 Cadastrando 14 novos atletas com estatísticas equilibradas...');
  const fakeUsersData = [
    { name: 'Rodrigo Silva', email: 'rodrigo@outlook.com', position: 'Atacante', goals: 28, assists: 14, matchesPlayed: 32, seed: 'rodrigo' },
    { name: 'Lucas Santos', email: 'lucas@outlook.com', position: 'Atacante', goals: 22, assists: 10, matchesPlayed: 30, seed: 'lucas' },
    { name: 'Felipe Costa', email: 'felipe@outlook.com', position: 'Meio-campo', goals: 12, assists: 22, matchesPlayed: 28, seed: 'felipe' },
    { name: 'Mateus Oliveira', email: 'mateus@outlook.com', position: 'Meio-campo', goals: 8, assists: 16, matchesPlayed: 24, seed: 'mateus' },
    { name: 'Bruno Souza', email: 'bruno@outlook.com', position: 'Volante', goals: 5, assists: 8, matchesPlayed: 26, seed: 'bruno' },
    { name: 'Diego Lima', email: 'diego@outlook.com', position: 'Volante', goals: 3, assists: 6, matchesPlayed: 22, seed: 'diego' },
    { name: 'Rafael Pereira', email: 'rafael@outlook.com', position: 'Lateral', goals: 4, assists: 11, matchesPlayed: 27, seed: 'rafael' },
    { name: 'Gabriel Alves', email: 'gabriel@outlook.com', position: 'Lateral', goals: 2, assists: 9, matchesPlayed: 25, seed: 'gabriel' },
    { name: 'Thiago Mendes', email: 'thiago@outlook.com', position: 'Zagueiro', goals: 1, assists: 4, matchesPlayed: 29, seed: 'thiago' },
    { name: 'André Ribeiro', email: 'andre@outlook.com', position: 'Zagueiro', goals: 2, assists: 2, matchesPlayed: 23, seed: 'andre' },
    { name: 'Alexandre Correia', email: 'alexandre@outlook.com', position: 'Zagueiro', goals: 0, assists: 1, matchesPlayed: 20, seed: 'alexandre' },
    { name: 'Leonardo Martins', email: 'leonardo@outlook.com', position: 'Goleiro', goals: 0, assists: 0, matchesPlayed: 31, seed: 'leonardo' },
    { name: 'Julio César', email: 'julio@outlook.com', position: 'Goleiro', goals: 0, assists: 0, matchesPlayed: 26, seed: 'julio' },
    { name: 'Marcelo Vieira', email: 'marcelo@outlook.com', position: 'Goleiro', goals: 0, assists: 0, matchesPlayed: 15, seed: 'marcelo' },
  ];

  const createdUsers = [mainUser];
  for (const u of fakeUsersData) {
    const user = await prisma.user.create({
      data: {
        name: u.name,
        email: u.email,
        password,
        role: 'USER',
        position: u.position,
        goals: u.goals,
        assists: u.assists,
        matchesPlayed: u.matchesPlayed,
        image: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${u.seed}`
      }
    });
    createdUsers.push(user);
  }

  // 2. Cadastrar 10 Times
  console.log('🛡️ Cadastrando 10 times amadores...');
  const fakeTeamsData = [
    { name: 'Real Matismo FC', seed: 'realmatismo' },
    { name: 'Boca Juniors de Maringá', seed: 'bocajuniors' },
    { name: 'Unidos do Terceiro Tempo', seed: 'terceirotempo' },
    { name: 'Racha-Pix Esporte Clube', seed: 'rachapix' },
    { name: 'Cerveja & Resenha FC', seed: 'cervejaresenha' },
    { name: 'PSG de Várzea', seed: 'psgvarzea' },
    { name: 'Dortmund Alvinegro', seed: 'dortmund' },
    { name: 'Atlético Canela', seed: 'atleticocanela' },
    { name: 'Estrela Vermelha de Maringá', seed: 'estrelavermelha' },
    { name: 'Só Canelas FC', seed: 'socanelas' },
  ];

  const createdTeams = [];
  for (const t of fakeTeamsData) {
    const team = await prisma.team.create({
      data: {
        name: t.name,
        logo: `https://api.dicebear.com/7.x/identicon/svg?seed=${t.seed}`
      }
    });
    createdTeams.push(team);
  }

  // 3. Cadastrar 5 Locais de jogo
  console.log('📍 Cadastrando 5 arenas esportivas (incluindo Unicesumar)...');
  const fakeVenuesData = [
    { name: 'Quadra Society da Unicesumar', address: 'Av. Guedner, 1610 - Jardim Aclimação, Maringá - PR', type: 'Society' },
    { name: 'Arena Central Maringá', address: 'Av. Colombo, 4200 - Zona 7, Maringá - PR', type: 'Sintético' },
    { name: 'Golaço Centro Esportivo', address: 'Rua Marquês de Abrantes, 85 - Zona 4, Maringá - PR', type: 'Grama Natural' },
    { name: 'Futsal Clube Maringá', address: 'Av. Brasil, 2200 - Centro, Maringá - PR', type: 'Salão' },
    { name: 'Society Parque do Ingá', address: 'Av. São Paulo, 120 - Zona 1, Maringá - PR', type: 'Society' }
  ];

  const createdVenues = [];
  for (const v of fakeVenuesData) {
    const venue = await prisma.venue.create({
      data: {
        name: v.name,
        address: v.address,
        type: v.type,
        createdById: mainUser.id,
        image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=600&auto=format&fit=crop'
      }
    });
    createdVenues.push(venue);
  }

  // 4. Cadastrar Partidas Históricas e Ativas
  console.log('⚽ Gerando partidas finalizadas, ao vivo e agendadas...');
  
  // A. Partida Finalizada 1 (Na Unicesumar)
  const matchFinished1 = await prisma.match.create({
    data: {
      date: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 14 dias atrás
      venueId: createdVenues[0].id, // Unicesumar
      status: 'FINISHED',
      createdById: mainUser.id,
      teamAId: createdTeams[0].id, // Real Matismo
      teamBId: createdTeams[1].id, // Boca Juniors
      scoreA: 5,
      scoreB: 3,
      teamAName: createdTeams[0].name,
      teamBName: createdTeams[1].name
    }
  });

  // Escalação da Partida 1
  // Time A
  for (let i = 0; i < 6; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchFinished1.id,
        userId: createdUsers[i].id,
        team: 'A'
      }
    });
  }
  // Time B
  for (let i = 6; i < 12; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchFinished1.id,
        userId: createdUsers[i].id,
        team: 'B'
      }
    });
  }

  // B. Partida Finalizada 2 (Arena Central)
  const matchFinished2 = await prisma.match.create({
    data: {
      date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 dias atrás
      venueId: createdVenues[1].id,
      status: 'FINISHED',
      createdById: mainUser.id,
      teamAId: createdTeams[4].id, // Cerveja & Resenha
      teamBId: createdTeams[2].id, // Unidos do Terceiro Tempo
      scoreA: 2,
      scoreB: 2,
      teamAName: createdTeams[4].name,
      teamBName: createdTeams[2].name
    }
  });
  // Adiciona alguns confirmados genéricos
  for (let i = 2; i < 10; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchFinished2.id,
        userId: createdUsers[i].id,
        team: i % 2 === 0 ? 'A' : 'B'
      }
    });
  }

  // C. Partida Ao Vivo (Parque do Ingá)
  const matchLive = await prisma.match.create({
    data: {
      date: new Date(),
      venueId: createdVenues[4].id, // Parque do Ingá
      status: 'LIVE',
      createdById: mainUser.id,
      teamAId: createdTeams[3].id, // Racha-Pix
      teamBId: createdTeams[6].id, // Dortmund
      scoreA: 2,
      scoreB: 1,
      teamAName: createdTeams[3].name,
      teamBName: createdTeams[6].name,
      actualStartTime: new Date(Date.now() - 30 * 60000) // começou há 30 min
    }
  });

  // Confirmados da Partida Ao Vivo
  for (let i = 0; i < 5; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchLive.id,
        userId: createdUsers[i].id,
        team: 'A'
      }
    });
  }
  for (let i = 5; i < 10; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchLive.id,
        userId: createdUsers[i].id,
        team: 'B'
      }
    });
  }

  // Eventos na timeline da Partida Ao Vivo
  await prisma.matchEvent.create({
    data: {
      matchId: matchLive.id,
      userId: createdUsers[1].id, // Rodrigo Silva (ATA)
      type: 'GOAL',
      minute: 12
    }
  });
  await prisma.matchEvent.create({
    data: {
      matchId: matchLive.id,
      userId: createdUsers[2].id, // Lucas Santos (ATA)
      type: 'GOAL',
      minute: 20
    }
  });
  await prisma.matchEvent.create({
    data: {
      matchId: matchLive.id,
      userId: mainUser.id, // Guilherme Caniato (MEI) - Gol do Usuário!
      type: 'GOAL',
      minute: 28
    }
  });

  // D. Próxima Partida 1 - AGENDADA (Na Unicesumar!)
  // Excelente para testar o Sorteador Inteligente (Smart Draft)
  const matchScheduled1 = await prisma.match.create({
    data: {
      date: new Date(Date.now() + 6 * 60 * 60 * 1000), // Daqui a 6 horas
      venueId: createdVenues[0].id, // Unicesumar
      status: 'SCHEDULED',
      createdById: mainUser.id,
      teamAName: 'Time A',
      teamBName: 'Time B'
    }
  });

  // Inscreve 12 jogadores em status "NONE" (Sem time - aguardando sorteio)
  // Inclui 2 goleiros (Julio e Leonardo) e 10 de linha com OVRs bem variados para testar o balanço estrito
  const lineupIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12]; // 12 atletas (Julio César na pos 12 é GOL, Leonardo na pos 11 é GOL)
  for (const idx of lineupIndices) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchScheduled1.id,
        userId: createdUsers[idx].id,
        team: 'NONE' // Todos na sala de espera aguardando draft
      }
    });
  }

  // E. Próxima Partida 2 - AGENDADA (Golaço)
  const matchScheduled2 = await prisma.match.create({
    data: {
      date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Amanhã
      venueId: createdVenues[2].id,
      status: 'SCHEDULED',
      createdById: mainUser.id,
      teamAName: createdTeams[8].name, // Estrela Vermelha
      teamBName: createdTeams[5].name // PSG de Várzea
    }
  });
  // Adiciona alguns confirmados padrão
  for (let i = 0; i < 4; i++) {
    await prisma.matchPlayer.create({
      data: {
        matchId: matchScheduled2.id,
        userId: createdUsers[i].id,
        team: 'NONE'
      }
    });
  }

  console.log('----------------------------------------------------');
  console.log('🎉 BANCO DE DADOS POPULADO E PURGADO COM SUCESSO! 🎉');
  console.log(`👤 Usuário Preservado: Guilherme Caniato (${mainUser.email})`);
  console.log(`👥 Atletas Registrados: ${createdUsers.length} (com nomes realistas)`);
  console.log(`🛡️ Times Fundados: ${createdTeams.length}`);
  console.log(`📍 Arenas de Jogo: ${createdVenues.length} (incluindo Unicesumar)`);
  console.log(`⚽ Partidas Criadas: 2 Encerradas, 1 Ao Vivo, 2 Agendadas`);
  console.log('👉 Todos os usuários criados usam a senha padrão: 123456');
  console.log('👉 Use a partida agendada na Unicesumar para testar a organização (Smart Draft)!');
  console.log('----------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('Erro na carga dos dados:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
