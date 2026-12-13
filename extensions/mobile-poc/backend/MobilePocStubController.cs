using Duplo.Ai.DataManagement.AccessControl;
using Duplo.Ai.DataManagement.Controllers.User.Resource;
using Duplo.Ai.Model;
using Duplo.Ai.Model.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Duplo.Extension.MobilePoc;

/// <summary>Workspace-scoped CRUD for the stub resource; not used by the UI.</summary>
[ApiController]
[Route("v1/aiservicedesk/user/data/workspaces/{workspaceId}/environment/extensions/mobile-poc-stubs")]
[AccessControl(Parent = typeof(Workspace), ParentIdProperty = "OwnerWorkspaceId")]
public class MobilePocStubsController : ResourcesController<MobilePocStub, MobilePocStubSpec, MobilePocStubResult>
{
    public MobilePocStubsController(IEntityService<MobilePocStub> service, ILogger<MobilePocStubsController> logger)
        : base(service, logger)
    {
    }
}
