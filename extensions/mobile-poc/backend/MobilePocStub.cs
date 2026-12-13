using Duplo.Ai.DataManagement.Interfaces;
using Duplo.Ai.DataManagement.Services;
using Duplo.Ai.Model.Attributes;
using Duplo.Ai.Model.Interfaces;
using Duplo.Ai.Model.Resource;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using MongoDB.Bson.Serialization.Attributes;

namespace Duplo.Extension.MobilePoc;

// Stub resource: the UI never calls it, it only gives the agent a typed backend to register.

/// <summary>Unused spec.</summary>
[BsonIgnoreExtraElements]
public class MobilePocStubSpec : BaseSpec
{
    public string? Note { get; set; }
}

/// <summary>Unused result.</summary>
[BsonIgnoreExtraElements]
public class MobilePocStubResult : BaseResult
{
    public string? Note { get; set; }
}

[BsonCollection("extension_mobile_poc_stubs")]
[BsonIgnoreExtraElements]
public class MobilePocStub : ResourceBase<MobilePocStubSpec, MobilePocStubResult>
{
    public override string GetTicketOriginType() => "MobilePocStub";
    public override string GetTicketOriginSubType() => "mobile-poc-stub";
}

public class MobilePocStubHooks : DefaultEntityHooks<MobilePocStub>
{
}

public class MobilePocStubService : ResourceServiceBase<MobilePocStub, MobilePocStubSpec, MobilePocStubResult>
{
    public MobilePocStubService(
        IRepository<MobilePocStub> repository,
        ILogger<MobilePocStubService> logger,
        IServiceScopeFactory scopeFactory,
        IHttpContextAccessor httpContextAccessor)
        : base(repository, logger, scopeFactory, httpContextAccessor)
    {
    }

    // No provisioning skill exists for this stub.
    protected override bool IsProvisioningNeeded(MobilePocStub resource) => false;
}
