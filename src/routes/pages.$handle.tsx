import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { Truck, Search, ExternalLink } from "lucide-react";
import { getShopifyPageByHandle } from "@/lib/pages.functions";
import { sanitizeHtml } from "@/lib/sanitize";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";

const LOCAL_PAGES: Record<string, { title: string; body?: string }> = {
  "pagina-de-rastreio": { title: "Rastreie seu pedido" },
  "termos-de-uso": {
    title: "Termos de Uso",
    body: `
      <p>Antes de utilizar os serviços da <strong>Hoverboard Brasil</strong>, leia atentamente estes Termos de Uso. Ao navegar no site ou realizar uma compra, o usuário declara que leu, compreendeu e concorda integralmente com estas condições, bem como com nossa Política de Privacidade e Política de Trocas e Devoluções.</p>

      <h2>1. Finalidade do Site</h2>
      <p><strong>1.1</strong> A Hoverboard Brasil é uma loja virtual especializada na comercialização de hoverboards, mobilidade elétrica e acessórios.</p>
      <p><strong>1.2</strong> Todas as informações sobre produtos, preços e prazos são exibidas de forma clara e atualizada. Reservamo-nos o direito de corrigir eventuais erros de digitação ou atualização de estoque.</p>

      <h2>2. Cadastro e Responsabilidade do Usuário</h2>
      <p><strong>2.1</strong> Para realizar compras, o usuário deve ter capacidade civil (ser maior de 18 anos ou estar devidamente representado).</p>
      <p><strong>2.2</strong> O usuário é o único responsável pela veracidade dos dados fornecidos e pela segurança de sua senha de acesso.</p>
      <p><strong>2.3</strong> Informações de endereço incorretas ou incompletas são de responsabilidade do cliente. Caso o produto retorne por erro de endereço, um novo frete poderá ser cobrado para o reenvio.</p>

      <h2>3. Processo de Compra e Pagamento</h2>
      <p><strong>3.1</strong> O pedido só será processado após a confirmação do pagamento pela instituição financeira ou gateway de pagamento.</p>
      <p><strong>3.2</strong> A Hoverboard Brasil reserva-se o direito de cancelar pedidos em casos de suspeita de fraude, inconsistência de dados ou impossibilidade de débito.</p>

      <h2>4. Entrega e Logística</h2>
      <p><strong>4.1</strong> A entrega é realizada por parceiros logísticos (Correios ou Transportadoras).</p>
      <p><strong>4.2</strong> A Hoverboard Brasil responsabiliza-se pela chegada do produto ao destino em perfeitas condições. Em caso de extravios ou danos durante o transporte, garantimos o suporte necessário para o reenvio do item ou estorno do valor, conforme o Código de Defesa do Consumidor.</p>
      <p><strong>4.3</strong> O prazo de entrega começa a contar a partir da aprovação do pagamento e processamento do pedido.</p>

      <h2>5. Propriedade Intelectual</h2>
      <p><strong>5.1</strong> Todo o conteúdo do site (textos, imagens, logotipos e design) é de propriedade exclusiva da Hoverboard Brasil. É proibida a reprodução total ou parcial sem autorização prévia.</p>

      <h2>6. Limitação de Responsabilidade e Uso do Produto</h2>
      <p><strong>6.1</strong> O hoverboard é um equipamento eletrônico que exige cuidados. A Hoverboard Brasil não se responsabiliza por danos decorrentes do uso inadequado, falta de equipamentos de proteção (capacete, joelheiras) ou modificações não autorizadas no aparelho.</p>
      <p><strong>6.2</strong> Recomendamos a leitura atenta do manual de instruções antes do primeiro uso.</p>

      <h2>7. Direito de Arrependimento e Cancelamento</h2>
      <p><strong>7.1</strong> Em conformidade com o Art. 49 do CDC, o cliente pode solicitar o cancelamento por arrependimento em até 7 dias corridos após o recebimento, através do e-mail <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a>.</p>

      <h2>8. Modificações nos Termos</h2>
      <p><strong>8.1</strong> A Hoverboard Brasil poderá alterar estes Termos a qualquer momento para adequação legal ou melhoria dos serviços. As alterações entram em vigor imediatamente após a publicação no site.</p>
    `,
  },
  "formas-de-pagamento": {
    title: "Formas de Pagamento e Segurança",
    body: `
      <p>A Hoverboard Brasil utiliza as tecnologias mais avançadas para garantir que sua experiência de compra seja 100% segura. Nosso compromisso é proteger a integridade, a confidencialidade e a privacidade dos seus dados em cada etapa da navegação.</p>

      <h2>1. Criptografia de Dados (SSL)</h2>
      <p>Todo o tráfego de dados em nosso site é criptografado utilizando o certificado SSL (Secure Socket Layer).</p>
      <p><strong>O que isso significa?</strong> Que todas as informações que você digita, como seus dados pessoais e endereço, são codificadas antes de serem enviadas, impedindo que sejam interceptadas por terceiros. Você pode conferir o "cadeado fechado" na barra de endereços do seu navegador.</p>

      <h2>2. Segurança nos Pagamentos</h2>
      <p>A segurança financeira é nossa prioridade máxima.</p>
      <ul>
        <li><strong>Não Armazenamento de Cartões:</strong> A Hoverboard Brasil não armazena o número do seu cartão de crédito ou código de segurança em nossos servidores.</li>
        <li><strong>Processamento Blindado:</strong> Os pagamentos são processados por gateways de pagamento renomados e certificados com o padrão PCI-DSS (Payment Card Industry Data Security Standard), o nível mais alto de segurança para transações online no mundo.</li>
      </ul>

      <h2>3. Infraestrutura e Monitoramento</h2>
      <ul>
        <li><strong>Firewalls de Alta Performance:</strong> Utilizamos barreiras digitais que bloqueiam tentativas de invasão e acessos não autorizados ao nosso banco de dados.</li>
        <li><strong>Monitoramento 24/7:</strong> Nossos sistemas são monitorados ininterruptamente para identificar e mitigar qualquer atividade suspeita em tempo real.</li>
        <li><strong>Hospedagem Segura:</strong> Seus dados são armazenados em servidores que contam com redundância e proteção física rigorosa.</li>
      </ul>

      <h2>4. Gestão Interna e Sigilo</h2>
      <ul>
        <li><strong>Acesso Restrito:</strong> Apenas colaboradores autorizados têm acesso aos dados estritamente necessários para o envio do seu pedido.</li>
        <li><strong>Treinamento Contínuo:</strong> Nossa equipe é treinada regularmente nas melhores práticas de segurança da informação e conformidade com a LGPD.</li>
      </ul>

      <h2>5. Selos e Certificações</h2>
      <p>Trabalhamos com os parceiros tecnológicos mais robustos do mercado para garantir que a Hoverboard Brasil seja um ambiente seguro para você e sua família. Nossas práticas seguem os padrões estabelecidos pela Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>

      <h2>Dicas de Segurança para o Cliente</h2>
      <p>Para sua maior proteção, a Hoverboard Brasil recomenda:</p>
      <ul>
        <li>Nunca compartilhe sua senha com terceiros.</li>
        <li>Certifique-se de estar no domínio oficial: <strong>www.hoverboardbrasil.com.br</strong>.</li>
        <li>A Hoverboard Brasil nunca solicita dados de cartão de crédito ou senhas por telefone ou WhatsApp.</li>
      </ul>

      <p>Dúvidas sobre nossa segurança? Estamos à disposição para esclarecimentos através dos nossos canais oficiais:<br/>
      E-mail: <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a></p>
    `,
  },
  "politica-de-privacidade": {
    title: "Política de Privacidade",
    body: `
      <p>A Hoverboard Brasil valoriza a confiança de seus clientes e tem como princípio fundamental o respeito à privacidade e à proteção de dados pessoais. Esta política descreve como coletamos, utilizamos e protegemos suas informações, em total conformidade com a Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018).</p>

      <h2>1. Coleta de Informações</h2>
      <p>Coletamos apenas os dados estritamente necessários para processar seus pedidos e oferecer uma experiência de navegação segura.</p>
      <ul>
        <li><strong>Dados Cadastrais:</strong> Nome completo, CPF, e-mail, telefone e endereço de entrega (coletados no fechamento da compra ou cadastro).</li>
        <li><strong>Dados de Navegação:</strong> Endereço IP, tipo de navegador, páginas visitadas e tempo de permanência, coletados de forma automatizada para fins estatísticos e de segurança.</li>
        <li><strong>Cookies:</strong> Utilizamos cookies para reconhecer seu navegador, personalizar sua experiência e lembrar itens no seu carrinho de compras. Você pode desativar os cookies nas configurações do seu navegador a qualquer momento.</li>
      </ul>

      <h2>2. Finalidade do Uso dos Dados</h2>
      <p>Seus dados são utilizados para:</p>
      <ul>
        <li>Viabilizar o faturamento e a entrega dos produtos adquiridos.</li>
        <li>Processar pagamentos de forma segura através de nossos parceiros financeiros.</li>
        <li>Enviar atualizações sobre o status do seu pedido.</li>
        <li>Prestar suporte técnico e atendimento pós-venda.</li>
        <li>Enviar ofertas e novidades (apenas mediante sua autorização prévia).</li>
      </ul>

      <h2>3. Compartilhamento de Dados com Terceiros</h2>
      <p>A Hoverboard Brasil não comercializa, aluga ou compartilha seus dados pessoais com terceiros para fins publicitários. O compartilhamento ocorre apenas quando estritamente necessário para a operação da loja, com:</p>
      <ul>
        <li><strong>Transportadoras e Correios:</strong> Para a entrega dos produtos.</li>
        <li><strong>Gateways de Pagamento:</strong> Para o processamento seguro das transações financeiras.</li>
        <li><strong>Autoridades Judiciais:</strong> Quando houver requisição legal ou determinação judicial.</li>
      </ul>

      <h2>4. Segurança e Retenção de Dados</h2>
      <p>Adotamos medidas técnicas de segurança, como criptografia SSL e firewalls, para garantir que seus dados não sejam perdidos, acessados ou alterados indevidamente. Os dados são mantidos em nossos sistemas pelo tempo necessário para cumprir as finalidades descritas ou conforme exigido por obrigações legais e fiscais.</p>

      <h2>5. Seus Direitos (LGPD)</h2>
      <p>Como titular dos dados, você tem o direito de, a qualquer momento, solicitar à Hoverboard Brasil:</p>
      <ul>
        <li>A confirmação da existência de tratamento de seus dados.</li>
        <li>O acesso aos seus dados pessoais armazenados.</li>
        <li>A correção de dados incompletos ou inexatos.</li>
        <li>A exclusão definitiva de seus dados (exceto quando a manutenção for exigida por lei).</li>
      </ul>

      <h2>6. Gestão de Comunicações (Opt-out)</h2>
      <p>Respeitamos sua caixa de entrada. Caso não deseje mais receber nossos e-mails informativos, você pode:</p>
      <ul>
        <li>Clicar no link de "Descadastrar" no rodapé de qualquer e-mail enviado.</li>
        <li>Solicitar o descadastramento via e-mail: <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a>.</li>
      </ul>

      <h2>7. Atualizações e Contato</h2>
      <p>Esta política pode ser atualizada periodicamente para refletir melhorias em nossos processos internos. Recomendamos a leitura eventual desta página.</p>
      <p>Para dúvidas, solicitações ou reclamações sobre sua privacidade, entre em contato com nosso Encarregado de Dados (DPO):<br/>
      E-mail: <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a></p>
    `,
  },
  "politica-de-trocas-e-devolucoes": {
    title: "Política de Trocas e Devoluções",
    body: `
      <p>Na Hoverboard Brasil, nossa prioridade é a sua satisfação e segurança. Por isso, nossa política foi estruturada rigorosamente de acordo com a Lei nº 8.078/1990 (Código de Defesa do Consumidor - CDC), garantindo transparência e respeito em cada etapa.</p>

      <h2>1. Direito de Arrependimento (Desistência)</h2>
      <p>Conforme o Art. 49 do CDC, o cliente tem o direito de desistir da compra em até <strong>7 (sete) dias corridos</strong> após o recebimento do produto, sem necessidade de justificativa.</p>
      <ul>
        <li><strong>Custos:</strong> O frete de devolução por arrependimento é totalmente gratuito para o cliente.</li>
        <li><strong>Condição:</strong> O produto deve ser devolvido em sua embalagem original, acompanhado de manuais e acessórios, sem indícios de uso.</li>
      </ul>

      <h2>2. Garantia Legal contra Defeitos</h2>
      <p>Hoverboards são bens duráveis. Por isso, oferecemos a <strong>Garantia Legal de 90 (noventa) dias</strong>, conforme previsto no CDC.</p>
      <p>Se o produto apresentar defeito de fabricação dentro deste prazo, a Hoverboard Brasil arcará com todos os custos de logística (coleta e reenvio).</p>
      <p><strong>Análise Técnica:</strong> O produto passará por uma análise. Caso seja constatado mau uso (quedas, contato com água, sobrecarga elétrica), a garantia poderá ser invalidada.</p>

      <h2>3. Procedimento para Solicitação</h2>
      <p>Para iniciar um processo de troca ou devolução, entre em contato com nossa central:<br/>
      📩 E-mail: <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a> (Informe o número do pedido e anexe fotos/vídeos se houver defeito).</p>

      <h2>4. Formas de Devolução (Logística Reversa)</h2>
      <p>As devoluções são realizadas via Correios.</p>
      <ul>
        <li>Nossa equipe enviará um Código de Postagem Gratuita por e-mail.</li>
        <li>Basta levar o produto embalado até a agência dos Correios mais próxima com a etiqueta enviada.</li>
      </ul>

      <h2>5. Prazos e Formas de Reembolso</h2>
      <p>O reembolso será processado em até <strong>7 (sete) dias úteis</strong> após o recebimento e conferência do produto em nosso centro de distribuição.</p>
      <ul>
        <li><strong>Cartão de Crédito:</strong> O estorno será solicitado à administradora do cartão. O crédito poderá aparecer em até duas faturas subsequentes (regra da operadora).</li>
        <li><strong>PIX:</strong> Devolução realizada diretamente na conta de origem em até 2 dias úteis após a aprovação.</li>
        <li><strong>Boleto Bancário:</strong> Reembolso via depósito ou transferência na conta do titular da compra em até 7 dias úteis.</li>
      </ul>

      <h2>6. Reembolso do Frete</h2>
      <p>Em casos de Direito de Arrependimento ou Produto com Defeito, o valor total pago (incluindo o frete de envio) será integralmente reembolsado ao consumidor.</p>

      <h2>7. Itens Não Elegíveis para Devolução</h2>
      <p>Não aceitaremos a devolução de produtos que apresentarem:</p>
      <ul>
        <li>Sinais claros de uso intenso ou desgaste físico.</li>
        <li>Danos causados por acidentes ou uso indevido (ex: saltos, manobras bruscas não suportadas pelo modelo).</li>
        <li>Ausência de itens obrigatórios (carregador, bateria ou acessórios inclusos).</li>
      </ul>

      <h2>Observação Importante sobre a Conferência</h2>
      <p>No ato da entrega, se a embalagem estiver visivelmente danificada ou aberta, o cliente deve recusar o recebimento e anotar o motivo no verso da nota fiscal, informando nossa equipe imediatamente.</p>

      <p><strong>Atendimento Hoverboard Brasil</strong><br/>
      <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a></p>
    `,
  },
  "politica-de-seguranca": {
    title: "Política de Segurança",
    body: `
      <p>A Hoverboard Brasil adota práticas rigorosas de segurança para proteger os dados pessoais de seus clientes e visitantes. Nosso objetivo é garantir que todas as informações sejam tratadas com total responsabilidade, segurança e transparência, em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018).</p>

      <h2>1. Gestão e Proteção de Dados</h2>
      <p><strong>1.1 Ambiente de Armazenamento:</strong> As informações coletadas são armazenadas em servidores de alta tecnologia, protegidos por controles físicos e digitais avançados. O acesso é restrito e monitorado para evitar qualquer forma de uso indevido, vazamento ou acesso não autorizado.</p>
      <p><strong>1.2 Recursos de Segurança:</strong> Utilizamos camadas modernas de proteção, incluindo firewalls, sistemas de prevenção contra intrusões (IPS) e autenticação reforçada, garantindo um ambiente blindado para navegação e compras.</p>

      <h2>2. Criptografia e Transações Seguras</h2>
      <p><strong>2.1 Protocolo SSL:</strong> Todas as comunicações realizadas em nosso site utilizam o protocolo de segurança SSL (Secure Socket Layer) com criptografia de 256 bits. Isso garante que seus dados pessoais e financeiros sejam transmitidos de forma ilegível para terceiros, desde o seu navegador até o nosso servidor.</p>
      <p><strong>2.2 Dados de Pagamento:</strong> A Hoverboard Brasil não armazena o número do seu cartão de crédito. As transações financeiras são processadas por parceiros de pagamento certificados (Gateways), que possuem o padrão de segurança internacional PCI-DSS.</p>

      <h2>3. Controle de Acesso às Informações</h2>
      <p><strong>3.1 Acesso Restrito:</strong> Somente profissionais devidamente autorizados e treinados têm acesso aos dados necessários para o processamento de pedidos e atendimento ao cliente, seguindo o princípio da necessidade mínima.</p>
      <p><strong>3.2 Confidencialidade:</strong> Todos os nossos colaboradores e parceiros firmam compromissos formais de confidencialidade e proteção de dados.</p>

      <h2>4. Monitoramento e Manutenção</h2>
      <p><strong>4.1 Atualizações Preventivas:</strong> Realizamos auditorias e atualizações frequentes em nossos sistemas para correção de vulnerabilidades, acompanhando as evoluções da segurança cibernética global.</p>
      <p><strong>4.2 Monitoramento Ativo:</strong> Mantemos vigilância 24/7 para identificar e bloquear comportamentos suspeitos, garantindo a integridade do site e a tranquilidade do consumidor.</p>

      <h2>5. Parceiros e Terceiros</h2>
      <p><strong>5.1 Seleção de Fornecedores:</strong> Trabalhamos exclusivamente com plataformas e fornecedores que comprovam padrões elevados de segurança e conformidade com a legislação brasileira.</p>
      <p><strong>5.2 Não Compartilhamento:</strong> A Hoverboard Brasil compromete-se a não vender, alugar ou repassar seus dados a terceiros para fins comerciais de terceiros.</p>

      <h2>6. Compromisso com o Consumidor</h2>
      <p>Mantemos um compromisso contínuo com a transparência. O usuário tem o direito de solicitar a consulta, correção ou exclusão de seus dados a qualquer momento, conforme previsto na LGPD.</p>

      <p><strong>Canais de Atendimento e Suporte à Privacidade:</strong> Caso tenha dúvidas sobre como seus dados são tratados ou queira exercer seus direitos, entre em contato:<br/>
      E-mail: <a href="mailto:sac@hoverboardbrasil.com.br">sac@hoverboardbrasil.com.br</a></p>
    `,
  },
};

const pageQuery = (handle: string) =>
  queryOptions({
    queryKey: ["page", handle],
    queryFn: async () => {
      const local = LOCAL_PAGES[handle];
      if (local) {
        return {
          id: handle,
          title: local.title,
          handle,
          body: local.body ?? "",
          bodySummary: "",
          seo: null,
          updatedAt: new Date().toISOString(),
        };
      }
      try {
        const p = await getShopifyPageByHandle({ data: { handle } });
        if (p) return p;
      } catch {
        // fall through to notFound
      }
      throw notFound();
    },
    staleTime: 1000 * 60 * 10,
  });

export const Route = createFileRoute("/pages/$handle")({
  head: ({ loaderData }) => {
    const page = loaderData as { title?: string; bodySummary?: string; seo?: { title: string | null; description: string | null } | null } | undefined;
    const description = page?.seo?.description || page?.bodySummary || "";
    const title = "Hoverboard Brasil - Mobilidade Elétrica";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
  loader: ({ context, params }) => {
    if (params.handle === "pagina-de-rastreio") {
      throw redirect({ to: "/meus-pedidos" });
    }
    return context.queryClient.ensureQueryData(pageQuery(params.handle));
  },
  component: PageView,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-black text-foreground">
        Página não encontrada
      </h1>
      <p className="mt-2 text-muted-foreground">
        O conteúdo que você procura não está disponível.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
      >
        Voltar à loja
      </Link>
    </div>
  ),
  errorComponent: RouteErrorFallback,
});

function PageView() {
  const { handle } = Route.useParams();
  const { data: page } = useSuspenseQuery(pageQuery(handle));

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-display text-3xl font-black tracking-tight text-foreground sm:text-4xl">
          {page.title}
        </h1>
      </header>
      {handle === "pagina-de-rastreio" ? (
        <TrackingWidget />
      ) : (
        <div
          className="prose prose-invert max-w-none prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-a:text-accent prose-strong:text-foreground prose-li:text-muted-foreground [&_img]:select-none [&_img]:pointer-events-auto"
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).tagName === "IMG") e.preventDefault();
          }}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.body) }}
        />
      )}
    </article>
  );
}

function TrackingWidget() {
  const [code, setCode] = useState("");
  const trimmed = code.trim();
  const trackingUrl = trimmed
    ? `https://www.linkcorreios.com.br/?id=${encodeURIComponent(trimmed)}`
    : "";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface/40 p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Truck className="h-5 w-5" />
          </span>
          <p className="text-sm text-muted-foreground">
            Insira seu código de rastreamento para acompanhar a entrega.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!trackingUrl) return;
            window.open(trackingUrl, "_blank", "noopener,noreferrer");
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ex.: BR123456789BR"
              className="h-12 w-full rounded-full border border-border bg-background pl-10 pr-4 font-mono text-sm tracking-wider text-foreground placeholder:text-muted-foreground outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/30"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>
          <button
            type="submit"
            disabled={!trimmed}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground glow-brand transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Rastrear <ExternalLink className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">
          O rastreamento abrirá em uma nova aba via Link Correios.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface/20 p-6 text-sm text-muted-foreground">
        <h2 className="mb-2 font-display text-base font-bold text-foreground">
          Não recebeu o código?
        </h2>
        <p>
          O código de rastreio é enviado por e-mail em até 2 dias úteis após a
          confirmação do pagamento. Verifique também a caixa de spam ou fale
          com nosso suporte pelo WhatsApp.
        </p>
      </div>
    </div>
  );
}
