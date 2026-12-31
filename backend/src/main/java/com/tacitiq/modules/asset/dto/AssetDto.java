package com.tacitiq.modules.asset.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AssetDto {
    private UUID id;
    @NotBlank @Size(max=50) private String tagNumber;
    @NotBlank @Size(max=100) private String assetType;
    private UUID parentAssetId;
    @NotBlank @Size(max=10) private String criticality;
    @NotNull @DecimalMin("0") @DecimalMax("1") private Double healthScore;
    @NotNull private LocalDate installationDate;
    private UUID digitalTwinId;
    @NotBlank @Size(max=100) private String plantArea;
    private String oemModel;
}
