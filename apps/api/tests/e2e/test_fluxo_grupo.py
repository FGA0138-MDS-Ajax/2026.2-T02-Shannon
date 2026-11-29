"""Fluxo de grupo: duas pessoas entram no mesmo grupo e competem.

Ana cria o grupo e o hábito; Bia entra pelo código de convite; as duas fazem
check-in no hábito do grupo e enxergam o feed e o ranking. Cada passo usa só o
que o anterior devolveu (token, `group_id`, `invite_code`, ids dos hábitos).
"""

from tests.e2e import passos


def test_dois_usuarios_competem_no_grupo(api):
  # 1. Ana cria o grupo e vira a única integrante, como administradora.
  ana = passos.cadastrar(api, "ana")
  grupo = passos.criar_grupo(api, ana, "Corredores", "check_ins")
  group_id = grupo["id"]
  codigo = grupo["invite_code"]
  assert codigo
  assert grupo["my_role"] == "admin"
  assert grupo["members_count"] == 1

  # 2. Ana cria o hábito do grupo, já com meta.
  habito = passos.criar_habito_do_grupo(api, ana, group_id, "Correr junto")
  habit_id = habito["id"]
  assert habito["group"]["id"] == group_id
  assert habito["goal"]["period"] == "day"

  # 3. Bia se cadastra e vê a prévia pelo código, sem ser membro ainda.
  bia = passos.cadastrar(api, "bia")
  previa = passos.previa_do_grupo(api, bia, codigo)
  assert previa["id"] == group_id
  assert previa["name"] == "Corredores"
  assert previa["members_count"] == 1

  # 4. Bia entra pelo código: vira membra e passa a ver o hábito do grupo.
  entrada = passos.entrar_no_grupo(api, bia, codigo)
  assert entrada["id"] == group_id
  assert entrada["members_count"] == 2
  assert entrada["my_role"] == "member"
  assert [h["id"] for h in passos.listar_habitos_do_grupo(api, bia, group_id)] == [
    habit_id
  ]
  assert [g["id"] for g in passos.listar_grupos(api, bia)] == [group_id]

  # 5. Cada uma faz o seu check-in no hábito do grupo (Ana primeiro).
  checkin_ana = passos.fazer_checkin(api, ana, [habit_id], "Corrida da Ana")
  checkin_bia = passos.fazer_checkin(api, bia, [habit_id], "Corrida da Bia")

  # 6. Feed: os dois check-ins, do mais novo (Bia) ao mais antigo (Ana).
  feed = passos.feed_do_grupo(api, ana, group_id)
  assert [item["id"] for item in feed["items"]] == [
    checkin_bia["id"],
    checkin_ana["id"],
  ]
  assert [item["author"]["id"] for item in feed["items"]] == [bia.id, ana.id]
  assert [item["title"] for item in feed["items"]] == [
    "Corrida da Bia",
    "Corrida da Ana",
  ]
  assert all([h["id"] for h in item["habits"]] == [habit_id] for item in feed["items"])
  assert feed["has_more"] is False

  # 7. Ranking, lido pela Bia: as duas aparecem. Cada uma fez check-in em 1 dia,
  # então empatam na posição 1 com 1 ponto (as empatadas dividem a posição).
  ranking = passos.ranking_do_grupo(api, bia, group_id)
  assert ranking["criterion"] == "check_ins"
  pontos = {item["user"]["id"]: item for item in ranking["items"]}
  assert set(pontos) == {ana.id, bia.id}
  assert pontos[ana.id]["score"] == 1
  assert pontos[bia.id]["score"] == 1
  assert pontos[ana.id]["position"] == 1
  assert pontos[bia.id]["position"] == 1
  assert ranking["me"] == {"position": 1, "score": 1}
